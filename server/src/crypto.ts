import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { config } from './config.ts'

export const sha256 = (...parts: (string | Uint8Array)[]) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest() }
export const newToken = () => randomBytes(32).toString('base64url')
export const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && timingSafeEqual(a, b)

/* Kode yang dibaca manusia: tanpa 0/O dan 1/I/L */
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const group = () => Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join('')
export const credentialCode = () => `VC-${group()}-${group()}`
export const requestCode = () => `RQ-${group()}-${group()}`
export const proofCode = () => `PR-${group()}-${group()}-${group()}`

/** Indeks buta untuk mencari nilai terenkripsi dengan kesamaan persis. */
export const blind = (kind: 'email' | 'proof' | 'request' | 'pop' | 'recovery' | 'pin' | 'nonce', value: string) => createHmac('sha256', config.indexKey).update(kind + '\0' + value).digest()

/*
 * Enkripsi amplop AES-256-GCM: [versi 1][panjang id][id kunci induk][iv 12][tag 16][kunci data 32][iv 12][tag 16][isi]
 * `aad` mengikat hasil ke barisnya, jadi sandi tidak bisa dipindah ke baris lain.
 */
function gcm(key: Uint8Array, plain: Uint8Array, aad: string) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(aad))
  const ct = Buffer.concat([c.update(plain), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct])
}
function ungcm(key: Uint8Array, b: Buffer, aad: string) {
  const d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12), { authTagLength: 16 }); d.setAAD(Buffer.from(aad)); d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()])
}
export function seal(plain: string, aad: string): Buffer {
  const [id, master] = config.masterKeys.entries().next().value!, dek = randomBytes(32), name = Buffer.from(id)
  return Buffer.concat([Buffer.from([1, name.length]), name, gcm(master, dek, 'dek:' + aad), gcm(dek, Buffer.from(plain), aad)])
}
export function unseal(data: Uint8Array, aad: string): string {
  const b = Buffer.from(data)
  if (b[0] !== 1) throw new Error('Versi enkripsi tidak dikenal')
  const n = 2 + b[1], master = config.masterKeys.get(b.subarray(2, n).toString())
  if (!master) throw new Error('Kunci induk untuk data ini tidak tersedia')
  return ungcm(ungcm(master, b.subarray(n, n + 60), 'dek:' + aad), b.subarray(n + 60), aad).toString()
}

/** Segel ulang dengan kunci induk terbaru. Null jika sudah memakai kunci itu. */
export function rewrap(data: Uint8Array, aad: string): Buffer | null {
  const b = Buffer.from(data)
  return b.subarray(2, 2 + b[1]).toString() === config.masterKeys.keys().next().value ? null : seal(unseal(b, aad), aad)
}

/* Kata sandi */
const N = process.env.NODE_TEST_CONTEXT ? 2 ** 12 : 2 ** 17
/** Satu hitungan memakai sekitar 128 MB. Tanpa batas, banyak percobaan masuk sekaligus bisa menghabiskan memori server kecil. */
export class Busy extends Error {}
const LANES = 2, WAITING = 40, line: (() => void)[] = []
let active = 0
async function derive(pw: string, salt: Uint8Array, n: number) {
  if (active >= LANES) { if (line.length >= WAITING) throw new Busy('antrean kata sandi penuh'); await new Promise<void>((go) => line.push(go)) } else active++
  try { return await compute(pw, salt, n) } finally { const next = line.shift(); if (next) next(); else active-- }
}
const compute = (pw: string, salt: Uint8Array, n: number) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize('NFKC'), salt, 32, { N: n, r: 8, p: 1, maxmem: 256 * n * 8 }, (e, k) => (e ? no(e) : ok(k))))
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `scrypt$${N}$${salt.toString('base64')}$${(await derive(pw, salt, N)).toString('base64')}` }
const dummy = hashPassword(newToken())
/** Tanpa hash (akun tidak ada) tetap menghitung, supaya waktu jawabnya sama. */
export async function checkPassword(pw: string, stored?: string) {
  const [, n, salt, hash] = (stored ?? (await dummy)).split('$')
  const good = same(await derive(pw, Buffer.from(salt, 'base64'), Number(n)), Buffer.from(hash, 'base64'))
  return good && !!stored
}
