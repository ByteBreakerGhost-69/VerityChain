import { deflateSync } from 'node:zlib'
import { Hono } from 'hono'
import { importJWK, type JWK, SignJWT } from 'jose'
import { z } from 'zod'
import { chainInfo, logId } from '../chain.ts'
import { config } from '../config.ts'
import { blind, unseal } from '../crypto.ts'
import { type CredentialRow, SELECT, verifyRow } from '../credentials.ts'
import type { Db } from '../db.ts'
import { body, type Env, Fail, ip, limit, notFound, uuid } from '../http.ts'
import { inclusion, latest, logJwks } from '../log.ts'

export const verifyRoute = (db: Db) => new Hono<Env>().post('/', async (c) => {
  const b = await body(c, z.object({ code: z.string().max(200) })), code = b.code.trim().toUpperCase(), checkedAt = new Date()
  await limit(db, 'periksa', ip(c), 60, 60)
  const isProof = /^PR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)
  if (!isProof && !/^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return c.json({ result: 'malformed', checkedAt })
  let proof: { id: string; credential_id: string; audience: string; purpose: string; claim_keys: string[] } | undefined
  if (isProof) {
    // Kode salah, ditarik, dan kedaluwarsa dijawab sama supaya tidak memberi petunjuk
    ;[proof] = await db.q('update presentations set checks = checks + 1 where code_idx = $1 and withdrawn_at is null and expires_at > now() returning id, credential_id, audience, purpose, claim_keys', [blind('proof', code)])
    if (!proof) return c.json({ result: 'unknown', checkedAt })
  }
  const [r] = await db.q<CredentialRow>(`${SELECT} where c.id = $1`, [proof?.credential_id ?? code])
  if (!r) return c.json({ result: 'unknown', checkedAt })
  const v = await verifyRow(db.q, r, proof?.claim_keys ?? [])
  return c.json({
    result: v.result, checks: v.checks, checkedAt, code, issuer: r.issuer, title: r.title, issuedAt: r.issued_at, expiresAt: r.expires_at,
    ...(proof && { audience: proof.audience, purpose: proof.purpose }),
    // Bukti lengkap memuat sidik yang sama di setiap pemeriksaan, jadi untuk kode bukti hanya tautan transaksinya yang diberikan
    ...(v.chain && { chain: { network: v.chain.network, at: v.chain.at, url: v.chain.url, ...(!proof && { proof: v.chain.proof }) } }),
    claims: v.result === 'tampered' ? [] : r.fields.map((f) => ({ key: f.key, label: f.label, value: v.claims[f.key] ?? null })),
  })
})

/** Titik akhir standar: dapat diperiksa pihak ketiga tanpa memakai API kami. */
export const publicRoutes = (db: Db) => new Hono<Env>()
  .use(async (c, next) => { await next(); c.header('access-control-allow-origin', '*') })
  .get('/.well-known/jwt-vc-issuer/issuers/:slug', async (c) => {
    const [o] = await db.q<{ slug: string }>("select slug from orgs where slug = $1 and state <> 'ditinjau' and state <> 'ditolak'", [c.req.param('slug')])
    if (!o) throw notFound('Penerbit')
    return c.json({ issuer: `${config.origin}/issuers/${o.slug}`, jwks_uri: `${config.origin}/issuers/${o.slug}/jwks.json` })
  })
  .get('/issuers/:slug/jwks.json', async (c) => {
    const keys = await db.q<{ public_jwk: JWK }>("select k.public_jwk from issuer_keys k join orgs o on o.id = k.org_id where o.slug = $1 and k.state <> 'bocor'", [c.req.param('slug')])
    if (!keys.length) throw notFound('Penerbit')
    return c.json({ keys: keys.map((k) => k.public_jwk) }, 200, { 'cache-control': 'public, max-age=300' })
  })
  .get('/status/:id', async (c) => {
    const id = uuid(c.req.param('id'))
    const [l] = await db.q<{ size: number; kid: string; private_enc: Uint8Array; slug: string }>("select l.size, k.kid, k.private_enc, o.slug from status_lists l join orgs o on o.id = l.org_id join issuer_keys k on k.org_id = o.id and k.state = 'aktif' where l.id = $1", [id])
    if (!l) throw notFound('Daftar status')
    // 2 bit per kredensial: 0 berlaku, 1 dicabut, 2 ditangguhkan
    const bits = Buffer.alloc(Math.ceil(l.size / 4))
    for (const r of await db.q<{ status_index: number; status: string }>("select status_index, status from credentials where status_list_id = $1 and status <> 'active'", [id])) bits[r.status_index >> 2] |= (r.status === 'revoked' ? 1 : 2) << ((r.status_index & 3) * 2)
    const now = Math.floor(Date.now() / 1000)
    const jwt = await new SignJWT({ iss: `${config.origin}/issuers/${l.slug}`, sub: `${config.origin}/status/${id}`, iat: now, exp: now + 86400, ttl: 300, status_list: { bits: 2, lst: deflateSync(bits).toString('base64url') } })
      .setProtectedHeader({ alg: 'ES256', typ: 'statuslist+jwt', kid: l.kid }).sign(await importJWK(JSON.parse(unseal(l.private_enc, 'issuer-key:' + l.kid)), 'ES256'))
    return c.body(jwt, 200, { 'content-type': 'application/statuslist+jwt', 'cache-control': 'public, max-age=300' })
  })
  .get('/log/checkpoint', async (c) => {
    const k = await latest(db.q)
    if (!k) throw notFound('Checkpoint')
    return c.json({ size: k.size, root: Buffer.from(k.root).toString('base64url'), at: k.at, statement: k.statement, chainRef: k.chain_ref })
  })
  .get('/log/chain', async (c) => {
    const i = await chainInfo(db.q)
    if (!i) throw notFound('Catatan blockchain')
    return c.json({ network: i.network, chainId: i.chainId, contract: i.contract, logId: '0x' + logId().toString('hex'), last: i.last })
  })
  .get('/log/jwks.json', async (c) => c.json(await logJwks(db.q)))
  .get('/log/proof/:hash', async (c) => {
    await limit(db, 'bukti-log', ip(c), 120, 60)
    const h = Buffer.from(c.req.param('hash'), 'base64url')
    if (h.length !== 32) throw new Fail(400, 'hash_salah', 'Hash harus SHA-256 dalam base64url.')
    const p = await inclusion(db.q, h)
    if (p.state !== 'included') throw notFound('Sidik')
    return c.json({ index: p.index, size: p.size, root: Buffer.from(p.root).toString('base64url'), proof: p.proof.map((x) => Buffer.from(x).toString('base64url')), statement: p.checkpoint.statement })
  })
