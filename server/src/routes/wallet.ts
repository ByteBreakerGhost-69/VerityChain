import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { config } from '../config.ts'
import { blind, proofCode, seal, unseal } from '../crypto.ts'
import { bind, type CredentialRow, present, SELECT, verdict, verifyRow } from '../credentials.ts'
import type { Db } from '../db.ts'
import { verifyKeyBinding, verifyPossession } from '../sdjwt.ts'
import { makeOffer } from './oid4vci.ts'
import { alias, body, confirmed, type Ctx, type Env, Fail, limit, notFound, user, uuid } from '../http.ts'

/** Nonce terikat sesi dan berlaku paling lama 20 menit, tanpa perlu disimpan. */
const popNonce = (c: Ctx, ago = 0) => blind('pop', `${user(c).sessionId}:${Math.floor(Date.now() / 600_000) - ago}`).toString('base64url')
const audienceOf = (code: string) => `${config.origin}/verify/${code}`
type Ask = { id: string; nonce: string; audience: string; purpose: string; expires_at: Date }
const openAsk = async (db: Db, code: string) => {
  const [r] = await db.q<Ask>('select id, nonce, audience, purpose, expires_at from verify_requests where code_idx = $1 and answered_at is null and expires_at > now()', [blind('request', code)])
  if (!r) throw new Fail(404, 'permintaan_berakhir', 'Permintaan ini tidak ada, sudah dijawab, atau sudah berakhir.')
  return r
}
const RequestCode = z.string().trim().toUpperCase().regex(/^RQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Kode permintaan diawali RQ.')

export const walletRoutes = (db: Db) => new Hono<Env>()
  .get('/', async (c) => {
    const u = user(c)
    const rows = await db.q<CredentialRow>(`${SELECT} where c.subject_user_id = $1 order by c.issued_at desc limit 500`, [u.id])
    const pr = await db.q<{ id: string; code_enc: Uint8Array; credential_id: string; audience: string; purpose: string; claim_keys: string[]; created_at: Date; expires_at: Date; withdrawn_at: Date | null; checks: number }>('select * from presentations where user_id = $1 order by created_at desc limit 200', [u.id])
    return c.json({
      credentials: await present(db.q, rows, true),
      presentations: pr.map((p) => ({ id: p.id, code: unseal(p.code_enc, 'proof:' + p.id), credentialId: p.credential_id, audience: p.audience, purpose: p.purpose, keys: p.claim_keys, createdAt: p.created_at, expiresAt: p.expires_at, withdrawn: !!p.withdrawn_at, checks: p.checks })),
    })
  })
  .post('/presentations', async (c) => {
    const u = user(c)
    const b = await body(c, z.object({ credentialId: z.string().max(20), audience: z.string().trim().min(2, 'Tulis siapa yang akan menerima bukti ini.').max(160, 'Terlalu panjang.'), purpose: z.string().trim().min(2).max(160), keys: z.array(z.string().max(60)).max(60), days: z.number().int().min(1).max(90) }))
    await limit(db, 'bagi', u.id, 60, 3600)
    const out = await db.tx(async (q) => {
      const [r] = await q<CredentialRow>(`${SELECT} where c.id = $1 and c.subject_user_id = $2`, [b.credentialId, u.id])
      if (!r) throw notFound('Kredensial')
      if (r.status !== 'active' || (r.expires_at && +new Date(r.expires_at) < Date.now())) throw new Fail(409, 'tidak_aktif', 'Kredensial ini sedang tidak aktif, jadi belum bisa dibagikan.')
      const keys = [...new Set(b.keys)]
      if (keys.some((k) => !r.fields.some((f) => f.key === k))) throw new Fail(422, 'isian_salah', 'Ada klaim yang tidak dikenal.')
      const id = randomUUID(), code = proofCode(), until = new Date(Date.now() + b.days * 864e5)
      await q('insert into presentations (id, code_idx, code_enc, credential_id, user_id, audience, purpose, claim_keys, expires_at) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)', [id, blind('proof', code), seal(code, 'proof:' + id), r.id, u.id, b.audience, b.purpose, JSON.stringify(keys), until])
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Membagikan bukti', target: id, requestId: c.get('rid') })
      return { id, code, expiresAt: until }
    })
    return c.json(out, 201)
  })
  .post('/presentations/:id/withdraw', async (c) => {
    const u = user(c), id = uuid(c.req.param('id'))
    await db.tx(async (q) => {
      if (!(await q('update presentations set withdrawn_at = coalesce(withdrawn_at, now()) where id = $1 and user_id = $2 returning id', [id, u.id])).length) throw notFound('Bukti')
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Menarik bukti', target: id, requestId: c.get('rid') })
    })
    return c.json({ ok: true })
  })
  /** Kredensial asli (SD-JWT lengkap) supaya pemegang tidak terkunci di platform ini. */
  .get('/credentials/:id/export', async (c) => {
    const u = user(c)
    const [r] = await db.q<{ id: string; payload_enc: Uint8Array }>('select id, payload_enc from credentials where id = $1 and subject_user_id = $2', [c.req.param('id'), u.id])
    if (!r) throw notFound('Kredensial')
    return c.body(unseal(r.payload_enc, 'payload:' + r.id), 200, { 'content-type': 'application/dc+sd-jwt', 'content-disposition': `attachment; filename="${r.id}.sd-jwt"` })
  })
  .get('/holder-nonce', (c) => c.json({ nonce: popNonce(c), aud: config.origin }))
  /** Ikat kredensial ke kunci yang dibuat dan disimpan di perangkat pemegang. Server hanya menerima kunci publiknya. */
  .post('/credentials/:id/bind', async (c) => {
    const u = confirmed(c), b = await body(c, z.object({ proof: z.string().max(2000) }))
    await limit(db, 'ikat', u.id, 20, 3600)
    const key = await verifyPossession(b.proof, config.origin, [popNonce(c), popNonce(c, 1)]).catch(() => { throw new Fail(422, 'bukti_kunci_salah', 'Bukti dari perangkat ini tidak bisa diterima. Muat ulang halaman, lalu coba lagi.') })
    await bind(db, { id: u.id, alias: alias('pemegang', u.id) }, c.req.param('id'), key, c.get('rid'))
    return c.json({ ok: true })
  })
  /** Tawarkan kredensial ke dompet pihak lain. Setelah diterima, ikatannya berpindah ke dompet itu. */
  .post('/credentials/:id/offer', async (c) => {
    if (!config.oid4vci) throw notFound('Fitur')
    const u = confirmed(c)
    await limit(db, 'tawar', u.id, 20, 3600)
    return c.json(await makeOffer(db, u.id, c.req.param('id')), 201)
  })
  .post('/requests/open', async (c) => {
    const u = user(c), b = await body(c, z.object({ code: RequestCode }))
    await limit(db, 'buka-minta', u.id, 30, 600)
    const r = await openAsk(db, b.code)
    return c.json({ code: b.code, audience: r.audience, purpose: r.purpose, nonce: r.nonce, aud: audienceOf(b.code), expiresAt: r.expires_at })
  })
  /** Jawaban berupa SD-JWT+KB lengkap. Diperiksa seperti dari orang asing: isi, status, lalu tanda tangan pemegangnya. */
  .post('/requests/answer', async (c) => {
    const u = user(c), b = await body(c, z.object({ code: RequestCode, presentation: z.string().max(60_000) }))
    await limit(db, 'jawab-minta', u.id, 30, 600)
    const ask = await openAsk(db, b.code), cut = b.presentation.lastIndexOf('~') + 1, sd = b.presentation.slice(0, cut), kb = b.presentation.slice(cut)
    const refuse = () => new Fail(422, 'bukti_pemegang_salah', 'Bukti tidak bisa diterima. Pastikan kredensial ini diikat ke perangkat yang sedang kamu pakai.')
    let id: string, keys: string[]
    try { const [jwt, ...raw] = sd.split('~').slice(0, -1); id = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).code; keys = raw.map((d) => JSON.parse(Buffer.from(d, 'base64url').toString())[1]) } catch { throw refuse() }
    if (!kb || typeof id !== 'string') throw refuse()
    const out = await db.tx(async (q) => {
      const [r] = await q<CredentialRow>(`${SELECT} where c.id = $1 and c.subject_user_id = $2`, [id, u.id])
      if (!r) throw refuse()
      // Harus salinan yang berlaku sekarang, dengan disclosure yang benar-benar dari penerbit
      const stored = unseal(r.payload_enc, 'payload:' + r.id).split('~').slice(0, -1), sent = sd.split('~').slice(0, -1)
      if (stored[0] !== sent[0] || new Set(sent).size !== sent.length || sent.some((x) => !stored.includes(x))) throw refuse()
      try { await verifyKeyBinding(sd, kb, JSON.parse(Buffer.from(sent[0].split('.')[1], 'base64url').toString()).cnf, { aud: audienceOf(b.code), nonce: ask.nonce }) } catch { throw refuse() }
      const v = await verifyRow(q, r, keys), answer = verdict(r, v, b.code, { audience: ask.audience, purpose: ask.purpose })
      answer.checks.push({ key: 'holder', ok: true })
      const [won] = await q('update verify_requests set answered_at = now(), result_enc = $2 where id = $1 and answered_at is null and expires_at > now() returning id', [ask.id, seal(JSON.stringify(answer), 'request:' + ask.id)])
      if (!won) throw new Fail(404, 'permintaan_berakhir', 'Permintaan ini tidak ada, sudah dijawab, atau sudah berakhir.')
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Menjawab permintaan bukti', target: ask.id, requestId: c.get('rid') })
      return answer.result
    })
    return c.json({ result: out })
  })
