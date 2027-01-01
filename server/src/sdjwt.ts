import { randomBytes } from 'node:crypto'
import { compactVerify, importJWK, SignJWT, type JWK, type JWTPayload } from 'jose'
import { sha256 } from './crypto.ts'

/** SD-JWT (RFC 9901): JWT bertanda tangan hanya memuat hash tiap klaim; nilainya ada di disclosure terpisah. */
export type Disclosure = { key: string; value: string; raw: string }
const digest = (raw: string) => sha256(raw).toString('base64url')

export async function signSdJwt(claims: [string, string][], head: JWTPayload, key: { kid: string; jwk: JWK }) {
  const disclosures = claims.map(([key, value]) => ({ key, value, raw: Buffer.from(JSON.stringify([randomBytes(16).toString('base64url'), key, value])).toString('base64url') }))
  // Hash diurutkan supaya urutannya tidak membocorkan klaim mana yang mana
  const jwt = await new SignJWT({ ...head, _sd_alg: 'sha-256', _sd: disclosures.map((d) => digest(d.raw)).sort() })
    .setProtectedHeader({ alg: 'ES256', typ: 'dc+sd-jwt', kid: key.kid }).sign(await importJWK(key.jwk, 'ES256'))
  return { jwt, disclosures }
}
export const serialize = (jwt: string, d: Disclosure[]) => [jwt, ...d.map((x) => x.raw), ''].join('~')

/** Memeriksa tanda tangan dan kecocokan tiap disclosure. Melempar galat jika ada yang tidak cocok. */
export async function verifySdJwt(text: string, publicJwk: JWK) {
  const parts = text.split('~'), jwt = parts[0]
  if (parts.length < 2 || parts.at(-1) !== '') throw new Error('bentuk SD-JWT salah')
  const { payload, protectedHeader } = await compactVerify(jwt, await importJWK(publicJwk, 'ES256'), { algorithms: ['ES256'] })
  if (protectedHeader.typ !== 'dc+sd-jwt') throw new Error('tipe token salah')
  const body = JSON.parse(new TextDecoder().decode(payload)) as JWTPayload & { _sd: string[]; _sd_alg: string }
  if (body._sd_alg !== 'sha-256' || !Array.isArray(body._sd)) throw new Error('algoritma hash tidak didukung')
  const known = new Set(body._sd), claims: Record<string, string> = {}
  for (const raw of parts.slice(1, -1)) {
    if (!known.delete(digest(raw))) throw new Error('disclosure tidak cocok')
    const [, key, value] = JSON.parse(Buffer.from(raw, 'base64url').toString()) as [string, string, string]
    if (key in claims || key in body || key === '_sd' || key === '...') throw new Error('klaim ganda')
    claims[key] = value
  }
  return { jwt, body, claims }
}
