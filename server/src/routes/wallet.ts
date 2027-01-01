import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { blind, proofCode, seal, unseal } from '../crypto.ts'
import { type CredentialRow, present, SELECT } from '../credentials.ts'
import type { Db } from '../db.ts'
import { alias, body, type Env, Fail, limit, notFound, user, uuid } from '../http.ts'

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
