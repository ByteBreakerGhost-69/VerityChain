import { randomInt, randomUUID } from 'node:crypto'
import type { JWK } from 'jose'
import { z } from 'zod'
import { audit } from './audit.ts'
import { anchorsFrom, chainCheck, txUrl } from './chain.ts'
import { config } from './config.ts'
import { blind, credentialCode, same, seal, sha256, unseal } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { Fail, type Org, notFound } from './http.ts'
import { checkAverage, parseValue, TYPES, type Value } from './klaim.ts'
import { appendLeaf, inclusion, latest } from './log.ts'
import { notify, queueMail } from './mail.ts'
import { type Lang, SURAT } from './surat.ts'
import { holderJwk, serialize, signSdJwt, verifySdJwt } from './sdjwt.ts'

export const RESERVED = ['iss', 'iat', 'exp', 'nbf', 'vct', 'status', 'cnf', 'code', 'title', 'sub', 'aud', 'jti', 'nonce', 'sd_hash', 'aka_vcts', 'alg', 'typ', 'kid']
export const FieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/, 'Kunci klaim tidak sah.').refine((k) => !RESERVED.includes(k), 'Kunci ini dipakai sistem.'),
  label: z.string().trim().min(1, 'Setiap klaim perlu nama.').max(80, 'Nama klaim terlalu panjang.'),
  required: z.boolean(), sensitive: z.boolean(), sample: z.string().max(200).default(''), type: z.enum(TYPES).optional(),
})
export type Field = z.output<typeof FieldSchema>
type Row = {
  id: string; org_id: string; template_id: string; template_version: number; title: string; subject_user_id: string | null; subject_enc: Uint8Array; payload_enc: Uint8Array; kid: string
  status: 'active' | 'suspended' | 'revoked'; status_list_id: string; status_index: number; leaf_idx: number; holder_jkt: string | null; issued_at: Date; expires_at: Date | null; issuer: string; slug: string; org_state: string; fields: Field[]; kind: string
}
export const SELECT = `select c.*, o.name as issuer, o.slug, o.state as org_state, t.fields, t.kind from credentials c join orgs o on o.id = c.org_id join templates t on t.id = c.template_id and t.version = c.template_version`
/** Tambah bulan tanpa melompat: 31 Januari + 1 bulan adalah 28 atau 29 Februari, bukan 3 Maret. */
export function addMonths(at: Date, n: number) {
  const d = new Date(at), day = d.getUTCDate()
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n)
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()))
  return d
}
const LIST_SIZE = 1 << 17
const issUrl = (slug: string) => `${config.origin}/issuers/${slug}`
const statusUrl = (id: string) => `${config.origin}/status/${id}`

async function statusSlot(q: Q, orgId: string) {
  let [l] = await q<{ id: string; size: number }>('select id, size from status_lists where org_id = $1 and used < size / 2 order by created_at limit 1 for update', [orgId])
  if (!l) [l] = await q('insert into status_lists (id, org_id, size) values ($1, $2, $3) returning id, size', [randomUUID(), orgId, LIST_SIZE])
  await q('update status_lists set used = used + 1 where id = $1', [l.id])
  // Indeks acak supaya urutan penerbitan tidak terbaca dari daftar status
  for (;;) { const i = randomInt(l.size); if (!(await q('select 1 from credentials where status_list_id = $1 and status_index = $2 union all select 1 from retired_slots where status_list_id = $1 and status_index = $2', [l.id, i])).length) return { id: l.id, index: i } }
}

type Head = { slug: string; at: Date; exp: Date | null; templateId: string; version: number; id: string; title: string; slot: { id: string; index: number }; holder?: JWK }
export const vctUrl = (id: string, version: number) => `${config.origin}/vct/${id}/${version}`
const sign = (values: [string, Value][], h: Head, key: { kid: string; private_enc: Uint8Array }) => signSdJwt(values, {
  iss: issUrl(h.slug), iat: +h.at / 1000, ...(h.exp && { exp: +h.exp / 1000 }), vct: vctUrl(h.templateId, h.version), code: h.id, title: h.title,
  status: { status_list: { idx: h.slot.index, uri: statusUrl(h.slot.id) } }, ...(h.holder && { cnf: { jwk: h.holder } }),
}, { kid: key.kid, jwk: JSON.parse(unseal(key.private_enc, 'issuer-key:' + key.kid)) })

export async function issue(db: Db, o: Org, actor: { id: string; alias: string }, input: { templateId: string; email: string; values: Record<string, unknown> }, idem: string, requestId: string, lang: Lang = 'id') {
  const hash = sha256(config.indexKey, JSON.stringify([input.templateId, input.email, Object.entries(input.values).sort(([a], [b]) => (a < b ? -1 : 1))]))
  return db.tx(async (q) => {
    // Kunci per organisasi dan kunci idempotensi: kiriman ganda yang bersamaan menunggu giliran
    await q('select pg_advisory_xact_lock(7004, hashtext($1))', [o.id + idem])
    const [dup] = await q<{ id: string; request_hash: Uint8Array }>('select id, request_hash from credentials where org_id = $1 and idem_key = $2', [o.id, idem])
    if (dup) { if (!same(dup.request_hash, hash)) throw new Fail(409, 'kunci_dipakai', 'Permintaan ini sudah dipakai untuk isi yang berbeda.'); return { id: dup.id, repeated: true } }
    const [live] = await q<{ state: string }>('select state from orgs where id = $1 for share', [o.id])
    if (live.state !== 'terverifikasi') throw new Fail(403, 'belum_disetujui', 'Organisasi ini belum boleh menerbitkan.')
    const [t] = await q<{ version: number; name: string; months: number | null; fields: Field[] }>('select version, name, months, fields from templates where id = $1 and org_id = $2 order by version desc limit 1', [input.templateId, o.id])
    if (!t) throw notFound('Templat')
    const errs: Record<string, string> = {}, values: [string, Value][] = []
    for (const f of t.fields) { const p = parseValue(f.type, input.values[f.key]); if ('message' in p) errs[f.key] = p.message; else if (p.value) values.push([f.key, p.value]); else if (f.required) errs[f.key] = `${f.label} wajib diisi.` }
    const off = checkAverage(t.fields, new Map(values)); if (off && !errs[off[0]]) errs[off[0]] = off[1]
    for (const k of Object.keys(input.values)) if (!t.fields.some((f) => f.key === k)) errs[k] = 'Klaim ini tidak ada di templat.'
    if (Object.keys(errs).length) throw new Fail(422, 'isian_salah', 'Ada isian yang perlu diperbaiki.', errs)
    const [key] = await q<{ kid: string; private_enc: Uint8Array }>("select kid, private_enc from issuer_keys where org_id = $1 and state = 'aktif' for share", [o.id])
    if (!key) throw new Fail(503, 'tanpa_kunci', 'Kunci penerbit belum tersedia.')

    let id = credentialCode()
    while ((await q('select 1 from credentials where id = $1', [id])).length) id = credentialCode()
    const at = new Date(Math.floor(Date.now() / 1000) * 1000), exp = t.months ? addMonths(at, t.months) : null
    const slot = await statusSlot(q, o.id)
    const { jwt, disclosures } = await sign(values, { slug: o.slug, at, exp, templateId: input.templateId, version: t.version, id, title: t.name, slot }, key)
    const leaf = await appendLeaf(q, sha256(jwt)), idx = blind('email', input.email)
    const [holder] = await q<{ id: string; lang: Lang }>('select id, lang from users where email = $1 and email_verified_at is not null', [input.email])
    const named = values.find(([k]) => k === 'nama')?.[1], name = typeof named === 'string' ? named : 'Tanpa nama'
    await q(`insert into credentials (id, org_id, template_id, template_version, title, subject_user_id, subject_email_idx, subject_enc, payload_enc, kid, status_list_id, status_index, leaf_idx, issued_at, expires_at, issued_by, idem_key, request_hash)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [id, o.id, input.templateId, t.version, t.name, holder?.id ?? null, idx, seal(JSON.stringify({ name, email: input.email }), 'subject:' + id), seal(serialize(jwt, disclosures), 'payload:' + id), key.kid, slot.id, slot.index, leaf, at, exp, actor.id, idem, hash])
    await q("insert into credential_events (id, credential_id, at, kind) values ($1, $2, $3, 'issued')", [randomUUID(), id, at])
    const to = holder?.lang ?? lang // belum punya akun: pakai bahasa penerbitnya
    await queueMail(q, { to: input.email, lang: to, ...SURAT[to].credential(o.name, t.name, `${config.origin}/#/${holder ? 'dompet' : 'masuk?daftar=1'}`, !!holder) })
    await audit(q, { orgId: o.id, actorId: actor.id, actor: actor.alias, action: 'Menerbitkan', target: id, requestId })
    return { id, repeated: false }
  })
}

export const NEXT = { suspended: ['active'], revoked: ['active', 'suspended'], active: ['suspended'] } as const
export async function setStatus(db: Db, o: Org, actor: { id: string; alias: string }, id: string, to: keyof typeof NEXT, reason: string, requestId: string) {
  await db.tx(async (q) => {
    const [c] = await q<{ status: string }>('select status from credentials where id = $1 and org_id = $2 for update', [id, o.id])
    if (!c) throw notFound('Kredensial')
    if (c.status === to) return
    if (!(NEXT[to] as readonly string[]).includes(c.status)) throw new Fail(409, 'status_terkunci', 'Kredensial yang sudah dicabut tidak bisa diubah lagi.')
    await q('update credentials set status = $2 where id = $1', [id, to])
    await q('insert into credential_events (id, credential_id, kind, reason) values ($1, $2, $3, $4)', [randomUUID(), id, to === 'active' ? 'reactivated' : to, reason])
    await audit(q, { orgId: o.id, actorId: actor.id, actor: actor.alias, action: to === 'revoked' ? 'Mencabut' : to === 'suspended' ? 'Menangguhkan' : 'Mengaktifkan', target: id, requestId })
  })
}

/**
 * Terbitkan ulang kredensial yang sama dengan klaim `cnf` berisi kunci perangkat pemegang.
 * Salinan lama (tanpa ikatan, atau terikat ke perangkat sebelumnya) ditandai dicabut di daftar status, jadi tidak berguna bila bocor.
 */
export async function bind(db: Db, holder: { id: string; alias: string }, id: string, key: { jwk: JWK; jkt: string }, requestId: string) {
  await db.tx(async (q) => {
    await q('select 1 from credentials where id = $1 and subject_user_id = $2 for update', [id, holder.id])
    const [r] = await q<Row>(`${SELECT} where c.id = $1 and c.subject_user_id = $2`, [id, holder.id])
    if (!r) throw notFound('Kredensial')
    // Diperiksa penuh dulu: tanda tangan baru tidak boleh mengesahkan isi yang sudah diubah orang
    const v = await verifyRow(q, r, r.fields.map((f) => f.key))
    if (v.result !== 'valid') throw new Fail(409, 'tidak_aktif', 'Kredensial ini sedang tidak aktif, jadi belum bisa diikat.')
    if (r.holder_jkt === key.jkt) return
    const [k] = await q<{ kid: string; private_enc: Uint8Array }>("select kid, private_enc from issuer_keys where org_id = $1 and state = 'aktif' for share", [r.org_id])
    if (!k) throw new Fail(503, 'tanpa_kunci', 'Kunci penerbit belum tersedia.')
    const slot = await statusSlot(q, r.org_id)
    const { jwt, disclosures } = await sign(Object.entries(v.claims), { slug: r.slug, at: new Date(r.issued_at), exp: r.expires_at && new Date(r.expires_at), templateId: r.template_id, version: r.template_version, id, title: r.title, slot, holder: key.jwk }, k)
    const leaf = await appendLeaf(q, sha256(jwt))
    await q('insert into retired_slots (status_list_id, status_index, credential_id) values ($1, $2, $3)', [r.status_list_id, r.status_index, id])
    await q('update credentials set payload_enc = $2, kid = $3, status_list_id = $4, status_index = $5, leaf_idx = $6, holder_jkt = $7 where id = $1', [id, seal(serialize(jwt, disclosures), 'payload:' + id), k.kid, slot.id, slot.index, leaf, key.jkt])
    await q("insert into credential_events (id, credential_id, kind) values ($1, $2, 'bound')", [randomUUID(), id])
    await audit(q, { orgId: r.org_id, actorId: holder.id, actor: holder.alias, action: 'Mengikat kredensial', target: id, requestId })
    await notify(q, holder.id, 'ikat', r.title)
  })
}

/** Bentuk untuk tampilan. `full` hanya untuk pemegangnya; penerbit tidak melihat nilai sensitif lagi setelah terbit. */
export async function present(q: Q, rows: Row[], full: boolean) {
  const cp = await latest(q), ids = rows.map((r) => r.id)
  const evs = ids.length ? await q<{ credential_id: string; at: Date; kind: string; reason: string }>('select credential_id, at, kind, reason from credential_events where credential_id = any($1) order by at', [ids]) : []
  const cps = rows.length ? await q<{ size: number; at: Date; chain_ref: string | null }>('select size, at, chain_ref from log_checkpoints where size > $1 order by size', [Math.min(...rows.map((r) => r.leaf_idx))]) : []
  const chained = rows.length ? await anchorsFrom(q, Math.min(...rows.map((r) => r.leaf_idx))) : []
  return rows.map((r) => {
    const sub = JSON.parse(unseal(r.subject_enc, 'subject:' + r.id)) as { name: string; email: string }
    const claims: Record<string, Value> = {}
    for (const raw of unseal(r.payload_enc, 'payload:' + r.id).split('~').slice(1, -1)) { const [, k, v] = JSON.parse(Buffer.from(raw, 'base64url').toString()); claims[k] = v }
    const logged = cp && r.leaf_idx < cp.size ? cps.find((x) => x.size > r.leaf_idx) : undefined
    const events = evs.filter((e) => e.credential_id === r.id).map((e) => ({ at: e.at, kind: e.kind, reason: e.reason, ref: null as string | null }))
    if (logged) events.push({ at: logged.at, kind: 'logged', reason: '', ref: `${r.leaf_idx}` })
    const block = chained.find((a) => a.size > r.leaf_idx)
    if (block) events.push({ at: block.block_time!, kind: 'anchored', reason: '', ref: txUrl(block.tx_hash) ?? block.tx_hash })
    // Jam rantai bisa tertinggal dari jam server, padahal blok selalu menyusul log. Nilai sama: urutan push dipertahankan.
    const order = (e: { at: Date; kind: string }) => Math.max(+new Date(e.at), e.kind === 'anchored' && logged ? +new Date(logged.at) : 0)
    return {
      id: r.id, title: r.title, issuer: r.issuer, subject: sub.name, ...(full ? {} : { email: sub.email }), templateId: r.template_id, issuedAt: r.issued_at, expiresAt: r.expires_at, status: r.status, kind: r.kind, anchored: !!logged, bound: !!r.holder_jkt,
      claims: r.fields.filter((f) => f.key in claims).map((f) => ({ key: f.key, label: f.label, sensitive: f.sensitive, type: f.type, value: full || !f.sensitive ? claims[f.key] : null })),
      events: events.sort((a, b) => order(a) - order(b)),
    }
  })
}

export type Result = 'valid' | 'revoked' | 'expired' | 'suspended' | 'tampered' | 'unavailable'
const thumb = async (cnf: unknown) => (cnf ? (await holderJwk((cnf as { jwk?: unknown }).jwk)).jkt : null)
/** Periksa ulang semuanya dari bahan mentah; tidak mempercayai kolom database selain status. */
export async function verifyRow(q: Q, r: Row, keys: string[]) {
  const checks: { key: 'signature' | 'content' | 'log' | 'chain' | 'status'; ok: boolean | null }[] = []
  let claims: Record<string, Value> = {}, expired = false, sound = false, chain: Awaited<ReturnType<typeof chainCheck>> = null
  try {
    const [jwt, ...raw] = unseal(r.payload_enc, 'payload:' + r.id).split('~').slice(0, -1)
    // Hanya disclosure yang dipilih yang ikut diperiksa dan dikirim
    const open = raw.filter((d) => keys.includes(JSON.parse(Buffer.from(d, 'base64url').toString())[1]))
    const [k] = await q<{ public_jwk: JWK; state: string; retired_at: Date | null }>('select public_jwk, state, retired_at from issuer_keys where kid = $1 and org_id = $2', [r.kid, r.org_id])
    const v = await verifySdJwt([jwt, ...open, ''].join('~'), k.public_jwk, r.kid)
    const signed = k.state !== 'bocor' && !(k.retired_at && v.body.iat! * 1000 > +new Date(k.retired_at))
    checks.push({ key: 'signature', ok: signed })
    const st = (v.body as { status?: { status_list: { idx: number; uri: string } } }).status!.status_list
    const exp = v.body.exp ? v.body.exp * 1000 : null
    const bound = v.body.iss === issUrl(r.slug) && v.body.code === r.id && v.body.title === r.title && v.body.vct === vctUrl(r.template_id, r.template_version) && (await thumb(v.body.cnf)) === r.holder_jkt && st.idx === r.status_index && st.uri === statusUrl(r.status_list_id) && v.body.iat! * 1000 === +new Date(r.issued_at) && exp === (r.expires_at ? +new Date(r.expires_at) : null)
    checks.push({ key: 'content', ok: bound })
    const log = await inclusion(q, sha256(jwt), r.leaf_idx)
    checks.push({ key: 'log', ok: log.state === 'pending' ? null : log.state === 'included' })
    chain = await chainCheck(q, sha256(jwt), r.leaf_idx)
    if (chain) checks.push({ key: 'chain', ok: chain.ok })
    // Status harus sama dengan peristiwa terakhir di riwayat yang hanya bisa ditambah
    const [ev] = await q<{ kind: string }>("select kind from credential_events where credential_id = $1 and kind <> 'bound' order by at desc limit 1", [r.id])
    const agrees = (ev?.kind === 'suspended' || ev?.kind === 'revoked' ? ev.kind : ev ? 'active' : '') === r.status
    expired = !!exp && exp < Date.now(); claims = v.claims; sound = signed && bound && agrees && log.state !== 'missing' && chain?.ok !== false
  } catch { if (!checks.length) checks.push({ key: 'signature', ok: false }) }
  if (!sound) return { result: 'tampered' as Result, checks, claims: {} as Record<string, Value>, chain: null }
  const frozen = r.org_state !== 'terverifikasi'
  checks.push({ key: 'status', ok: frozen ? null : r.status === 'active' && !expired })
  const result: Result = r.status === 'revoked' ? 'revoked' : frozen ? 'unavailable' : r.status === 'suspended' ? 'suspended' : expired ? 'expired' : 'valid'
  return { result, checks, claims, chain: chain?.ok ? chain : null }
}
export type CredentialRow = Row

/** Jawaban untuk pemeriksa. Dipakai oleh kode VC, kode PR, dan permintaan bukti langsung. */
export const verdict = (r: Row, v: Awaited<ReturnType<typeof verifyRow>>, code: string, ask?: { audience: string; purpose: string }) => ({
  result: v.result, checks: v.checks as { key: string; ok: boolean | null }[], checkedAt: new Date(), code, issuer: r.issuer, title: r.title, issuedAt: r.issued_at, expiresAt: r.expires_at, kind: r.kind, ...ask,
  // Bukti lengkap memuat sidik yang sama di setiap pemeriksaan, jadi untuk kode bukti hanya tautan transaksinya yang diberikan
  ...(v.chain && { chain: { network: v.chain.network, at: v.chain.at, url: v.chain.url, ...(!ask && { proof: v.chain.proof }) } }),
  claims: v.result === 'tampered' ? [] : r.fields.map((f) => ({ key: f.key, label: f.label, type: f.type, value: v.claims[f.key] ?? null })),
})
