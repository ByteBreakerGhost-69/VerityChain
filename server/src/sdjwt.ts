import { randomBytes } from 'node:crypto'
import { calculateJwkThumbprint, compactVerify, decodeProtectedHeader, importJWK, SignJWT, type JWK, type JWTPayload } from 'jose'
import { sha256 } from './crypto.ts'
import { isValue, type Value } from './klaim.ts'

/** SD-JWT (RFC 9901): JWT bertanda tangan hanya memuat hash tiap klaim; nilainya ada di disclosure terpisah. */
export type Disclosure = { key: string; value: Value; raw: string }
const digest = (raw: string) => sha256(raw).toString('base64url')

export async function signSdJwt(claims: [string, Value][], head: JWTPayload, key: { kid: string; jwk: JWK }) {
  const disclosures = claims.map(([key, value]) => ({ key, value, raw: Buffer.from(JSON.stringify([randomBytes(16).toString('base64url'), key, value])).toString('base64url') }))
  // Hash diurutkan supaya urutannya tidak membocorkan klaim mana yang mana
  const jwt = await new SignJWT({ ...head, _sd_alg: 'sha-256', _sd: disclosures.map((d) => digest(d.raw)).sort() })
    .setProtectedHeader({ alg: 'ES256', typ: 'dc+sd-jwt', kid: key.kid }).sign(await importJWK(key.jwk, 'ES256'))
  return { jwt, disclosures }
}
export const serialize = (jwt: string, d: Disclosure[]) => [jwt, ...d.map((x) => x.raw), ''].join('~')

/** Memeriksa tanda tangan dan kecocokan tiap disclosure. Melempar galat jika ada yang tidak cocok. */
export async function verifySdJwt(text: string, publicJwk: JWK, kid?: string) {
  const parts = text.split('~'), jwt = parts[0]
  if (parts.length < 2 || parts.at(-1) !== '') throw new Error('bentuk SD-JWT salah')
  const { payload, protectedHeader } = await compactVerify(jwt, await importJWK(publicJwk, 'ES256'), { algorithms: ['ES256'] })
  if (protectedHeader.typ !== 'dc+sd-jwt') throw new Error('tipe token salah')
  if (kid !== undefined && protectedHeader.kid !== kid) throw new Error('pengenal kunci tidak cocok')
  const body = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload & { _sd: string[]; _sd_alg: string }
  if (body._sd_alg !== 'sha-256' || !Array.isArray(body._sd) || new Set(body._sd).size !== body._sd.length) throw new Error('algoritma hash tidak didukung')
  const known = new Set(body._sd), claims: Record<string, Value> = {}
  for (const raw of parts.slice(1, -1)) {
    if (!known.delete(digest(raw))) throw new Error('disclosure tidak cocok')
    const d = JSON.parse(Buffer.from(raw, 'base64url').toString()) as [string, string, Value]
    if (!Array.isArray(d) || d.length !== 3 || typeof d[0] !== 'string' || typeof d[1] !== 'string' || !isValue(d[2])) throw new Error('bentuk disclosure salah')
    const [, key, value] = d
    if (key in claims || key in body || key === '_sd' || key === '...') throw new Error('klaim ganda')
    claims[key] = value
  }
  return { jwt, body, claims }
}

/** Kunci publik perangkat pemegang: hanya EC P-256, tanpa bagian rahasia, dan tanpa kolom lain. */
export async function holderJwk(j: unknown): Promise<{ jwk: JWK; jkt: string }> {
  const k = j as JWK | undefined
  if (!k || k.kty !== 'EC' || k.crv !== 'P-256' || typeof k.x !== 'string' || typeof k.y !== 'string' || 'd' in k) throw new Error('kunci pemegang tidak didukung')
  const jwk = { kty: 'EC', crv: 'P-256', x: k.x, y: k.y }
  await importJWK(jwk, 'ES256')
  return { jwk, jkt: await calculateJwkThumbprint(jwk) }
}
const MAX_AGE = 300, SKEW = 60
const fresh = (iat: unknown, now: number) => typeof iat === 'number' && iat <= now + SKEW && iat >= now - MAX_AGE
/** Bukti bahwa perangkat memegang kunci privatnya saat mengikat kredensial. */
export async function verifyPossession(text: string, aud: string, nonces: string[], now = Date.now() / 1000) {
  const { jwk, jkt } = await holderJwk(decodeProtectedHeader(text).jwk)
  const { payload, protectedHeader } = await compactVerify(text, await importJWK(jwk, 'ES256'), { algorithms: ['ES256'] })
  const p = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload & { nonce?: string }
  if (protectedHeader.typ !== 'veritychain-holder+jwt' || p.aud !== aud || !p.nonce || !nonces.includes(p.nonce) || !fresh(p.iat, now)) throw new Error('bukti kepemilikan kunci tidak berlaku')
  return { jwk, jkt }
}
/** Bukti kunci dari dompet pihak lain (OpenID4VCI 1.0, lampiran F.1). Nonce-nya diperiksa pemanggil. */
export async function verifyWalletProof(text: string, aud: string, now = Date.now() / 1000) {
  const { jwk, jkt } = await holderJwk(decodeProtectedHeader(text).jwk)
  const { payload, protectedHeader } = await compactVerify(text, await importJWK(jwk, 'ES256'), { algorithms: ['ES256'] })
  const p = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload & { nonce?: unknown }
  if (protectedHeader.typ !== 'openid4vci-proof+jwt' || p.aud !== aud || !fresh(p.iat, now)) throw new Error('bukti kunci dompet tidak berlaku')
  return { jwk, jkt, nonce: p.nonce }
}
/** Key Binding JWT (RFC 9901, 7.3): ditandatangani kunci di klaim cnf, untuk penerima, nonce, dan isi yang persis ini. */
export async function verifyKeyBinding(sdJwt: string, kb: string, cnf: unknown, want: { aud: string; nonce: string }, now = Date.now() / 1000) {
  const { jwk } = await holderJwk((cnf as { jwk?: unknown } | undefined)?.jwk)
  const { payload, protectedHeader } = await compactVerify(kb, await importJWK(jwk, 'ES256'), { algorithms: ['ES256'] })
  const p = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload & { nonce?: string; sd_hash?: string }
  if (protectedHeader.typ !== 'kb+jwt') throw new Error('tipe bukti pemegang salah')
  if (p.aud !== want.aud) throw new Error('bukti ini untuk penerima lain')
  if (p.nonce !== want.nonce) throw new Error('nonce tidak cocok')
  if (!fresh(p.iat, now)) throw new Error('bukti pemegang sudah lama')
  if (p.sd_hash !== digest(sdJwt)) throw new Error('bukti tidak cocok dengan isi yang dikirim')
}
