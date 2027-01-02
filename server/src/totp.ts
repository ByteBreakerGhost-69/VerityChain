import { createHmac, randomBytes, randomInt } from 'node:crypto'
import { blind, same, seal, unseal } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { Fail, limit } from './http.ts'

/** TOTP (RFC 6238) dengan SHA-1, 6 angka, dan 30 detik: satu-satunya susunan yang dipahami semua aplikasi autentikator. */
const ABC32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function base32(b: Uint8Array) {
  let out = '', acc = 0, n = 0
  for (const x of b) { acc = (acc << 8) | x; n += 8; while (n >= 5) { n -= 5; out += ABC32[(acc >> n) & 31] } acc &= (1 << n) - 1 }
  return n ? out + ABC32[(acc << (5 - n)) & 31] : out
}
export function totp(secret: Uint8Array, step: number) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step))
  const h = createHmac('sha1', secret).update(m).digest(), at = h[19] & 15
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
export const newSecret = () => randomBytes(20)
export const sealSecret = (s: Uint8Array, userId: string) => seal(Buffer.from(s).toString('base64'), 'totp:' + userId)
export const otpauth = (s: Uint8Array, mail: string) => `otpauth://totp/VerityChain:${encodeURIComponent(mail)}?secret=${base32(s)}&issuer=VerityChain&algorithm=SHA1&digits=6&period=30`

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const recovery = () => Array.from({ length: 2 }, () => Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join('')).join('-')
const mark = (userId: string, code: string) => blind('recovery', userId + '\0' + code)
export async function newRecovery(q: Q, userId: string) {
  const codes = Array.from({ length: 10 }, recovery)
  await q('delete from recovery_codes where user_id = $1', [userId])
  for (const c of codes) await q('insert into recovery_codes (user_id, hash) values ($1, $2)', [userId, mark(userId, c)])
  return codes
}
/** Kode dari aplikasi (toleransi satu langkah) atau satu kode pemulihan. Keduanya hanya bisa dipakai sekali. */
export async function checkCode(db: Db, userId: string, raw: string, pending = false) {
  await limit(db, 'kode', userId, 10, 900)
  const code = raw.trim().toUpperCase().replace(/\s/g, ''), wrong = () => new Fail(401, 'kode_salah', 'Kode tidak cocok. Tunggu kode berikutnya di aplikasimu, lalu coba lagi.')
  if (/^\d{6}$/.test(code)) {
    const [u] = await db.q<{ totp_enc: Uint8Array | null }>(`select totp_enc from users where id = $1 and totp_at is ${pending ? '' : 'not '}null`, [userId])
    if (!u?.totp_enc) throw wrong()
    const secret = Buffer.from(unseal(u.totp_enc, 'totp:' + userId), 'base64'), now = Math.floor(Date.now() / 30_000)
    const hit = [now, now - 1, now + 1].find((s) => same(Buffer.from(totp(secret, s)), Buffer.from(code)))
    // Syarat totp_step menutup pemakaian ulang, juga saat dua permintaan datang bersamaan
    if (hit === undefined || !(await db.q('update users set totp_step = $2 where id = $1 and totp_step < $2 returning 1 as x', [userId, hit])).length) throw wrong()
    return
  }
  if (pending || !(await db.q('delete from recovery_codes where user_id = $1 and hash = $2 returning 1 as x', [userId, mark(userId, code)])).length) throw wrong()
}
