import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { config } from '../config.ts'
import { blind, newToken, same, sha256, unseal } from '../crypto.ts'
import { bind, type Field, vctUrl } from '../credentials.ts'
import type { Db } from '../db.ts'
import { alias, type Env, Fail, ip, limit, notFound } from '../http.ts'
import { verifyWalletProof } from '../sdjwt.ts'

/**
 * OpenID for Verifiable Credential Issuance 1.0, alur pre-authorized code, supaya dompet pihak lain bisa menerima kredensial.
 * Mati kecuali OID4VCI=1. Pemegang yang memulai dari dompetnya di sini; tidak ada jalan untuk meminta kredensial orang lain.
 */
const GRANT = 'urn:ietf:params:oauth:grant-type:pre-authorized_code'
const MINUTES = 10, TRIES = 5
const issuerId = (slug: string) => `${config.origin}/issuers/${slug}`
const configId = (template: string, version: number) => `${template}.${version}`
const pinMark = (id: string, pin: string) => blind('pin', id + '\0' + pin)

/** Nonce tanpa disimpan: acak, berumur 5 menit, dan hanya server ini yang bisa membuatnya. Token aksesnya sendiri sekali pakai. */
const nonceMark = (head: string) => blind('nonce', head).toString('base64url')
export const makeNonce = (now = Date.now()) => { const head = `${Math.floor(now / 1000) + 300}.${randomBytes(16).toString('base64url')}`; return `${head}.${nonceMark(head)}` }
export function goodNonce(n: unknown, now = Date.now()) {
  if (typeof n !== 'string') return false
  const at = n.lastIndexOf('.'), head = n.slice(0, at)
  return at > 0 && same(Buffer.from(n.slice(at + 1)), Buffer.from(nonceMark(head))) && Number(head.split('.')[0]) * 1000 > now
}

export async function makeOffer(db: Db, userId: string, credentialId: string) {
  const [r] = await db.q<{ slug: string; template_id: string; template_version: number; title: string }>(
    "select o.slug, c.template_id, c.template_version, c.title from credentials c join orgs o on o.id = c.org_id where c.id = $1 and c.subject_user_id = $2 and c.status = 'active' and o.state = 'terverifikasi' and (c.expires_at is null or c.expires_at > now())", [credentialId, userId])
  if (!r) throw notFound('Kredensial aktif')
  const id = randomUUID(), code = newToken(), pin = String(randomInt(1_000_000)).padStart(6, '0'), expiresAt = new Date(Date.now() + MINUTES * 60_000)
  await db.tx(async (q) => {
    await q('delete from wallet_offers where credential_id = $1', [credentialId])
    await q('insert into wallet_offers (id, credential_id, user_id, code_hash, pin_hash, expires_at) values ($1, $2, $3, $4, $5, $6)', [id, credentialId, userId, sha256(code), pinMark(id, pin), expiresAt])
  })
  const offer = {
    credential_issuer: issuerId(r.slug), credential_configuration_ids: [configId(r.template_id, r.template_version)],
    grants: { [GRANT]: { 'pre-authorized_code': code, tx_code: { input_mode: 'numeric', length: 6 } } },
  }
  return { uri: 'openid-credential-offer://?credential_offer=' + encodeURIComponent(JSON.stringify(offer)), pin, expiresAt }
}

class Refused extends Error { status: 400 | 401; constructor(code: string, status: 400 | 401 = 400) { super(code); this.status = status } }
export const oid4vciRoutes = (db: Db, settle?: (limit: number) => Promise<void>) => {
  const app = new Hono<Env>()
  if (!config.oid4vci) return app
  const verified = async (slug: string) => { const [o] = await db.q<{ id: string; name: string; slug: string }>("select id, name, slug from orgs where slug = $1 and state = 'terverifikasi'", [slug]); if (!o) throw notFound('Penerbit'); return o }
  const open = new Hono<Env>()
    .use(bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'invalid_request' }, 413) }))
    .use(async (c, next) => {
      c.header('access-control-allow-origin', '*')
      if (c.req.method === 'OPTIONS') { c.header('access-control-allow-headers', 'authorization, content-type'); c.header('access-control-allow-methods', 'POST'); return c.body(null, 204) }
      await next()
      if (settle) await settle(8000)
      c.header('cache-control', 'no-store'); c.header('access-control-allow-origin', '*')
    })
    .post('/nonce', async (c) => { await limit(db, 'vci-nonce', ip(c), 60, 60); return c.json({ c_nonce: makeNonce() }) })
    .post('/token', async (c) => {
      await limit(db, 'vci-token', ip(c), 30, 600)
      const b = await c.req.parseBody()
      if (b.grant_type !== GRANT) throw new Refused('unsupported_grant_type')
      const code = b['pre-authorized_code'], pin = b.tx_code
      if (typeof code !== 'string' || typeof pin !== 'string') throw new Refused('invalid_request')
      // Percobaan dihitung sebelum PIN dibandingkan, jadi tebakan serentak tidak bisa melewati batas
      const [o] = await db.q<{ id: string; pin_hash: Uint8Array }>('update wallet_offers set tries = tries + 1 where code_hash = $1 and token_hash is null and tries < $2 and expires_at > now() returning id, pin_hash', [sha256(code), TRIES])
      if (!o || !same(o.pin_hash, pinMark(o.id, pin))) throw new Refused('invalid_grant')
      const token = newToken()
      if (!(await db.q("update wallet_offers set token_hash = $2, expires_at = now() + interval '10 minutes' where id = $1 and token_hash is null returning 1 as x", [o.id, sha256(token)])).length) throw new Refused('invalid_grant')
      return c.json({ access_token: token, token_type: 'Bearer', expires_in: MINUTES * 60 })
    })
    .post('/credential', async (c) => {
      await limit(db, 'vci-kredensial', ip(c), 30, 600)
      const token = c.req.header('authorization')?.match(/^Bearer ([\w-]{20,100})$/i)?.[1]
      const [o] = token ? await db.q<{ id: string; credential_id: string; user_id: string; slug: string; template_id: string; template_version: number }>(
        'select w.id, w.credential_id, w.user_id, g.slug, c.template_id, c.template_version from wallet_offers w join credentials c on c.id = w.credential_id join orgs g on g.id = c.org_id join users u on u.id = w.user_id where w.token_hash = $1 and w.done_at is null and w.expires_at > now() and u.disabled_at is null', [sha256(token)]) : []
      if (!o) throw new Refused('invalid_token', 401)
      const b = await c.req.json().catch(() => null) as { credential_configuration_id?: unknown; proofs?: { jwt?: unknown } } | null
      if (!b || typeof b !== 'object') throw new Refused('invalid_credential_request')
      if (b.credential_configuration_id !== configId(o.template_id, o.template_version)) throw new Refused('unknown_credential_configuration')
      const proof = Array.isArray(b.proofs?.jwt) && b.proofs.jwt.length === 1 ? b.proofs.jwt[0] : null
      if (typeof proof !== 'string') throw new Refused('invalid_proof')
      const p = await verifyWalletProof(proof, issuerId(o.slug)).catch(() => { throw new Refused('invalid_proof') })
      if (!goodNonce(p.nonce)) throw new Refused('invalid_nonce')
      // Token ditandai terpakai lebih dulu, lalu dikembalikan kalau pengikatannya gagal
      if (!(await db.q('update wallet_offers set done_at = now() where id = $1 and done_at is null returning 1 as x', [o.id])).length) throw new Refused('invalid_token', 401)
      try { await bind(db, { id: o.user_id, alias: alias('pemegang', o.user_id) }, o.credential_id, p, c.get('rid')) } catch (e) {
        await db.q('update wallet_offers set done_at = null where id = $1', [o.id])
        if (e instanceof Fail && e.status < 500) throw new Refused('credential_request_denied')
        throw e
      }
      const [r] = await db.q<{ payload_enc: Uint8Array }>('select payload_enc from credentials where id = $1', [o.credential_id])
      return c.json({ credentials: [{ credential: unseal(r.payload_enc, 'payload:' + o.credential_id) }] })
    })
  open.onError((e, c) => {
    if (e instanceof Refused) { if (e.status === 401) c.header('www-authenticate', `Bearer error="${e.message}"`); return c.json({ error: e.message }, e.status) }
    if (e instanceof Fail && e.status === 429) return c.json({ error: 'slow_down' }, 429)
    throw e
  })
  return app
    .get('/.well-known/openid-credential-issuer/issuers/:slug', async (c) => {
      const o = await verified(c.req.param('slug'))
      // Hanya jenis yang pernah terbit: templat yang masih disusun tidak ikut terbuka
      const rows = await db.q<{ id: string; version: number; name: string; fields: Field[] }>('select t.id, t.version, t.name, t.fields from templates t where t.org_id = $1 and exists (select 1 from credentials c where c.template_id = t.id and c.template_version = t.version) order by t.created_at desc limit 200', [o.id])
      c.header('access-control-allow-origin', '*')
      return c.json({
        credential_issuer: issuerId(o.slug), credential_endpoint: `${config.origin}/oid4vci/credential`, nonce_endpoint: `${config.origin}/oid4vci/nonce`, display: [{ name: o.name }],
        credential_configurations_supported: Object.fromEntries(rows.map((t) => [configId(t.id, t.version), {
          format: 'dc+sd-jwt', vct: vctUrl(t.id, t.version), cryptographic_binding_methods_supported: ['jwk'], credential_signing_alg_values_supported: ['ES256'], proof_types_supported: { jwt: { proof_signing_alg_values_supported: ['ES256'] } },
          credential_metadata: { display: [{ name: t.name }], claims: t.fields.map((f) => ({ path: [f.key], mandatory: f.required, display: [{ name: f.label }] })) },
        }])),
      }, 200, { 'cache-control': 'public, max-age=60' })
    })
    .get('/.well-known/oauth-authorization-server/issuers/:slug', async (c) => {
      const o = await verified(c.req.param('slug'))
      c.header('access-control-allow-origin', '*')
      return c.json({ issuer: issuerId(o.slug), token_endpoint: `${config.origin}/oid4vci/token`, grant_types_supported: [GRANT], response_types_supported: [], token_endpoint_auth_methods_supported: ['none'], 'pre-authorized_grant_anonymous_access_supported': true }, 200, { 'cache-control': 'public, max-age=60' })
    })
    .route('/oid4vci', open)
}
