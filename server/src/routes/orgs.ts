import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import type { JWK } from 'jose'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { config } from '../config.ts'
import { newToken, seal, sha256 } from '../crypto.ts'
import { type CredentialRow, FieldSchema, issue, present, SELECT, setStatus } from '../credentials.ts'
import type { Db, Q } from '../db.ts'
import { alias, body, confirmed, type Ctx, type Env, Fail, limit, notFound, type Org, org, user, uuid } from '../http.ts'
import { isList } from '../klaim.ts'
import { newKey } from '../log.ts'
import { needMail, queueMail } from '../mail.ts'
import { type Lang, langOf, SURAT } from '../surat.ts'
import { email } from './auth.ts'

const ANY = ['admin', 'petugas', 'auditor'] as const, STAFF = ['admin', 'petugas'] as const, ADMIN = ['admin'] as const
const TemplateBody = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(2, 'Nama templat wajib diisi.').max(120, 'Nama terlalu panjang.'), note: z.string().trim().max(300).default(''),
  kind: z.enum(['', 'ijazah', 'transkrip']).default(''), months: z.number().int().min(1).max(1200).nullable(), fields: z.array(FieldSchema).min(1, 'Tambahkan setidaknya satu klaim.').max(60, 'Maksimal 60 klaim.'),
}).superRefine((t, x) => {
  if (new Set(t.fields.map((f) => f.key)).size !== t.fields.length) x.addIssue({ code: 'custom', path: ['fields'], message: 'Ada klaim dengan kunci yang sama.' })
  if (t.fields.some((f) => f.key === 'nama' && f.type && f.type !== 'text')) x.addIssue({ code: 'custom', path: ['fields'], message: 'Klaim nama harus berupa teks.' })
  if (t.fields.filter((f) => isList(f.type)).length > 1) x.addIssue({ code: 'custom', path: ['fields'], message: 'Satu templat hanya bisa memuat satu daftar nilai.' })
  if (!t.fields.some((f) => f.key === 'nama' && f.required)) x.addIssue({ code: 'custom', path: ['fields'], message: 'Klaim nama penerima harus ada dan wajib.' })
})
export async function createKey(q: Q, orgId: string, slug: string) {
  const k = await newKey(), kid = `${slug}-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 8)}`
  await q('insert into issuer_keys (kid, org_id, public_jwk, private_enc) values ($1, $2, $3::jsonb, $4)', [kid, orgId, JSON.stringify({ ...k.publicJwk, kid } satisfies JWK), seal(JSON.stringify(k.privateJwk), 'issuer-key:' + kid)])
  return kid
}
const me = (c: Ctx, o: Org) => ({ id: user(c).id, alias: alias(o.role, user(c).id) })
const mustKeepAdmin = async (q: Q, orgId: string) => { if (!(await q("select 1 from memberships where org_id = $1 and role = 'admin'", [orgId])).length) throw new Fail(409, 'admin_terakhir', 'Organisasi harus punya setidaknya satu admin.') }
const template = (t: Record<string, unknown>) => ({ id: t.id, version: t.version, name: t.name, note: t.note, months: t.months, fields: t.fields, kind: t.kind })

export const orgRoutes = (db: Db) => new Hono<Env>()
  .post('/orgs', async (c) => {
    const u = user(c), b = await body(c, z.object({ name: z.string().trim().min(3, 'Tulis nama resmi organisasi.').max(160, 'Nama terlalu panjang.'), website: z.union([z.literal(''), z.url({ protocol: /^https$/, message: 'Gunakan alamat https yang lengkap.' })]).default('') }))
    await limit(db, 'org', u.id, 5, 86400)
    const base = b.name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).replace(/-$/, '') || 'organisasi'
    const id = randomUUID()
    await db.tx(async (q) => {
      const taken = (await q('select 1 from orgs where slug = $1', [base])).length > 0
      await q('insert into orgs (id, slug, name, website, created_by) values ($1, $2, $3, $4, $5)', [id, taken ? `${base}-${id.slice(0, 6)}` : base, b.name, b.website, u.id])
      await q("insert into memberships (org_id, user_id, role) values ($1, $2, 'admin')", [id, u.id])
      await audit(q, { orgId: id, actorId: u.id, actor: alias('admin', u.id), action: 'Mengajukan organisasi', target: b.name, requestId: c.get('rid') })
    })
    return c.json({ id }, 201)
  })
  .get('/orgs/:org/templates', async (c) => {
    const o = await org(c, db.q, [...ANY])
    return c.json({ templates: (await db.q('select distinct on (id) * from templates where org_id = $1 order by id, version desc', [o.id])).sort((a, b) => +new Date(a.created_at as string) - +new Date(b.created_at as string)).map(template) })
  })
  .post('/orgs/:org/templates', async (c) => {
    const o = await org(c, db.q, [...STAFF]), b = await body(c, TemplateBody), m = me(c, o)
    await limit(db, 'templat', o.id, 120, 3600)
    const t = await db.tx(async (q) => {
      await q('select pg_advisory_xact_lock(7005, hashtext($1))', [o.id])
      const [old] = b.id ? await q<{ version: number }>('select max(version)::int as version from templates where id = $1 and org_id = $2 having count(*) > 0', [b.id, o.id]) : []
      if (b.id && !old) throw notFound('Templat')
      const [row] = await q('insert into templates (id, version, org_id, name, note, months, fields, created_by, kind) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9) returning *', [b.id ?? randomUUID(), (old?.version ?? 0) + 1, o.id, b.name, b.note, b.months, JSON.stringify(b.fields), m.id, b.kind])
      await audit(q, { orgId: o.id, actorId: m.id, actor: m.alias, action: old ? 'Mengubah templat' : 'Membuat templat', target: b.name, requestId: c.get('rid') })
      return row
    })
    return c.json(template(t), b.id ? 200 : 201)
  })
  .get('/orgs/:org/credentials', async (c) => {
    const o = await org(c, db.q, [...ANY]), before = c.req.query('before'), n = Math.min(500, Math.max(1, Number(c.req.query('limit')) || 200))
    if (before && !/^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(before)) throw new Fail(400, 'penanda_salah', 'Penanda halaman tidak sah.')
    const rows = await db.q<CredentialRow>(`${SELECT} where c.org_id = $1 ${before ? 'and (c.issued_at, c.id) < (select issued_at, id from credentials where id = $3 and org_id = $1)' : ''} order by c.issued_at desc, c.id desc limit $2`, before ? [o.id, n + 1, before] : [o.id, n + 1])
    return c.json({ credentials: await present(db.q, rows.slice(0, n), false), next: rows.length > n ? rows[n - 1].id : null })
  })
  .post('/orgs/:org/credentials', async (c) => {
    const o = await org(c, db.q, [...STAFF]), idem = c.req.header('idempotency-key') ?? ''
    // Kredensial palsu dari sesi yang dicuri tidak bisa ditarik dari ingatan orang, jadi kata sandinya diminta lagi tiap jam
    confirmed(c, 60)
    if (!/^[\w-]{16,80}$/.test(idem)) throw new Fail(400, 'perlu_kunci', 'Header Idempotency-Key wajib diisi.')
    const b = await body(c, z.object({ templateId: z.uuid(), email, values: z.record(z.string().max(60), z.union([z.string().max(2000), z.array(z.unknown()).max(120)])) }))
    await limit(db, 'terbit', o.id, 600, 3600)
    const r = await issue(db, o, me(c, o), b, idem, c.get('rid'), langOf(c))
    const [row] = await db.q<CredentialRow>(`${SELECT} where c.id = $1`, [r.id])
    return c.json((await present(db.q, [row], false))[0], r.repeated ? 200 : 201)
  })
  .post('/orgs/:org/credentials/:id/status', async (c) => {
    const o = await org(c, db.q, [...STAFF])
    const b = await body(c, z.object({ status: z.enum(['active', 'suspended', 'revoked']), reason: z.string().trim().min(5, 'Tulis alasan minimal 5 huruf.').max(300, 'Terlalu panjang.') }))
    if (b.status === 'revoked') confirmed(c)
    await limit(db, 'status', o.id, 600, 3600)
    await setStatus(db, o, me(c, o), c.req.param('id'), b.status, b.reason, c.get('rid'))
    const [row] = await db.q<CredentialRow>(`${SELECT} where c.id = $1 and c.org_id = $2`, [c.req.param('id'), o.id])
    return c.json((await present(db.q, [row], false))[0])
  })
  .get('/orgs/:org/audit', async (c) => {
    const o = await org(c, db.q, ['admin', 'auditor', 'petugas'])
    return c.json({ audit: await auditList(db.q, 'where org_id = $1', [o.id]) })
  })
  .get('/orgs/:org/members', async (c) => {
    const o = await org(c, db.q, [...ADMIN])
    return c.json({
      members: await db.q('select u.id, u.name, u.email, m.role from memberships m join users u on u.id = m.user_id where m.org_id = $1 order by u.name', [o.id]),
      invites: await db.q('select id, email, role, expires_at as "expiresAt" from invites where org_id = $1 and used_at is null and expires_at > now() order by expires_at', [o.id]),
      keys: await db.q('select kid, state, created_at as "createdAt", retired_at as "retiredAt" from issuer_keys where org_id = $1 order by created_at desc', [o.id]),
    })
  })
  .post('/orgs/:org/members', async (c) => {
    const o = await org(c, db.q, [...ADMIN]); confirmed(c)
    const b = await body(c, z.object({ email, role: z.enum(ANY) })), m = me(c, o), t = newToken(); needMail()
    // Nama organisasi yang belum ditinjau tidak boleh muncul di surel resmi kami: bisa dipakai menipu orang
    if (o.state !== 'terverifikasi') throw new Fail(403, 'belum_disetujui', 'Organisasi ini belum disetujui.')
    await limit(db, 'undang', o.id, 50, 86400)
    await db.tx(async (q) => {
      if ((await q('select 1 from memberships m join users u on u.id = m.user_id where m.org_id = $1 and u.email = $2', [o.id, b.email])).length) throw new Fail(409, 'sudah_anggota', 'Orang ini sudah menjadi anggota.')
      await q('delete from invites where org_id = $1 and email = $2 and used_at is null', [o.id, b.email])
      await q("insert into invites (id, token_hash, org_id, email, role, expires_at) values ($1, $2, $3, $4, $5, now() + interval '7 days')", [randomUUID(), sha256(t), o.id, b.email, b.role])
      const [known] = await q<{ lang: Lang }>('select lang from users where email = $1', [b.email]), lang = known?.lang ?? langOf(c)
      await queueMail(q, { to: b.email, lang, ...SURAT[lang].invite(o.name, b.role, `${config.origin}/#/undangan?token=${t}`) })
      await audit(q, { orgId: o.id, actorId: m.id, actor: m.alias, action: 'Mengundang anggota', target: b.role, requestId: c.get('rid') })
    })
    return c.json({ ok: true }, 201)
  })
  .post('/orgs/:org/members/:id/role', async (c) => {
    const o = await org(c, db.q, [...ADMIN]); confirmed(c)
    const b = await body(c, z.object({ role: z.enum(ANY) })), m = me(c, o), id = uuid(c.req.param('id'))
    await db.tx(async (q) => {
      await q('select 1 from memberships where org_id = $1 order by user_id for update', [o.id])
      if (!(await q('update memberships set role = $3 where org_id = $1 and user_id = $2 returning 1 as x', [o.id, id, b.role])).length) throw notFound('Anggota')
      await mustKeepAdmin(q, o.id)
      await audit(q, { orgId: o.id, actorId: m.id, actor: m.alias, action: 'Mengubah peran anggota', target: alias(b.role, id), requestId: c.get('rid') })
    })
    return c.json({ ok: true })
  })
  .delete('/orgs/:org/members/:id', async (c) => {
    const o = await org(c, db.q, [...ADMIN]); confirmed(c)
    const m = me(c, o), id = uuid(c.req.param('id'))
    await db.tx(async (q) => {
      await q('select 1 from memberships where org_id = $1 order by user_id for update', [o.id])
      const [gone] = await q<{ role: string }>('delete from memberships where org_id = $1 and user_id = $2 returning role', [o.id, id])
      if (gone) { await mustKeepAdmin(q, o.id); await audit(q, { orgId: o.id, actorId: m.id, actor: m.alias, action: 'Mengeluarkan anggota', target: alias(gone.role, id), requestId: c.get('rid') }) }
      else if (!(await q('delete from invites where org_id = $1 and id = $2 and used_at is null returning 1 as x', [o.id, id])).length) throw notFound('Anggota')
    })
    return c.json({ ok: true })
  })
  .post('/orgs/:org/keys/rotate', async (c) => {
    const o = await org(c, db.q, [...ADMIN]); confirmed(c)
    const b = await body(c, z.object({ compromised: z.boolean() })), m = me(c, o)
    await limit(db, 'kunci', o.id, 10, 86400)
    if (o.state !== 'terverifikasi') throw new Fail(403, 'belum_disetujui', 'Organisasi ini belum disetujui.')
    const kid = await db.tx(async (q) => {
      await q('select 1 from orgs where id = $1 for update', [o.id])
      await q("update issuer_keys set state = $2, retired_at = now() where org_id = $1 and state = 'aktif'", [o.id, b.compromised ? 'bocor' : 'pensiun'])
      const k = await createKey(q, o.id, o.slug)
      await audit(q, { orgId: o.id, actorId: m.id, actor: m.alias, action: b.compromised ? 'Menandai kunci bocor' : 'Memutar kunci', target: k, requestId: c.get('rid') })
      return k
    })
    return c.json({ kid })
  })
  .post('/invites/accept', async (c) => {
    const u = user(c), b = await body(c, z.object({ token: z.string().max(200) }))
    await limit(db, 'undangan', u.id, 20, 900)
    const id = await db.tx(async (q) => {
      const [i] = await q<{ id: string; org_id: string; role: 'admin' }>('select id, org_id, role from invites where token_hash = $1 and email = $2 and used_at is null and expires_at > now() for update', [sha256(b.token), u.email])
      if (!i) throw new Fail(400, 'undangan_salah', 'Undangan tidak berlaku untuk akun ini. Pastikan kamu masuk dengan surel yang diundang.')
      await q('update invites set used_at = now() where id = $1', [i.id])
      await q('insert into memberships (org_id, user_id, role) values ($1, $2, $3) on conflict (org_id, user_id) do nothing', [i.org_id, u.id, i.role])
      await audit(q, { orgId: i.org_id, actorId: u.id, actor: alias(i.role, u.id), action: 'Menerima undangan', target: i.role, requestId: c.get('rid') })
      return i.org_id
    })
    return c.json({ id })
  })

export const auditList = async (q: Q, where: string, params: unknown[]) => (await q<{ id: string; at: Date; actor: string; action: string; target: string; ok: boolean; seq: number }>(`select id, at, actor, action, target, ok, seq from audit ${where} order by seq desc limit 500`, params)).map((a) => ({ id: `AU-${String(a.seq).padStart(6, '0')}`, at: a.at, actor: a.actor, action: a.action, target: a.target, ok: a.ok }))
