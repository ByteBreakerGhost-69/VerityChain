import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context } from 'hono'
import { z } from 'zod'
import { config } from './config.ts'
import { sha256 } from './crypto.ts'
import type { Db, Q } from './db.ts'

export type User = { id: string; email: string; name: string; platformAdmin: boolean; sessionId: string; confirmedAt: Date }
export type Env = { Variables: { rid: string; user: User | null } }
export type Ctx = Context<Env>

export class Fail extends Error {
  status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 422 | 429 | 503
  code: string
  fields?: Record<string, string>
  constructor(status: Fail['status'], code: string, message: string, fields?: Record<string, string>) { super(message); this.status = status; this.code = code; this.fields = fields }
}
export const notFound = (what = 'Data') => new Fail(404, 'tidak_ada', `${what} tidak ditemukan.`)

export async function body<T extends z.ZodType>(c: Ctx, schema: T): Promise<z.output<T>> {
  let raw: unknown
  try { raw = await c.req.json() } catch { throw new Fail(400, 'json_rusak', 'Permintaan tidak bisa dibaca.') }
  const r = schema.safeParse(raw)
  if (!r.success) throw new Fail(422, 'isian_salah', 'Ada isian yang perlu diperbaiki.', Object.fromEntries(r.error.issues.map((i) => [i.path.join('.'), i.message]).reverse()))
  return r.data
}
export const user = (c: Ctx): User => { const u = c.get('user'); if (!u) throw new Fail(401, 'perlu_masuk', 'Masuk dulu untuk melanjutkan.'); return u }
/** Untuk tindakan berdampak besar: kata sandi harus baru dikonfirmasi. */
export function confirmed(c: Ctx, minutes = 10) {
  const u = user(c)
  if (Date.now() - new Date(u.confirmedAt).getTime() > minutes * 60_000) throw new Fail(403, 'perlu_konfirmasi', 'Masukkan kata sandi lagi untuk melanjutkan.')
  return u
}
export const platform = (c: Ctx) => { const u = user(c); if (!u.platformAdmin) throw notFound('Halaman'); return u }
export type OrgRole = 'admin' | 'petugas' | 'auditor'
export type Org = { id: string; slug: string; name: string; state: string; role: OrgRole }
export async function org(c: Ctx, q: Q, roles: OrgRole[]): Promise<Org> {
  const u = user(c), id = uuid(c.req.param('org') ?? '')
  const [o] = await q<Org>('select o.id, o.slug, o.name, o.state, m.role from orgs o join memberships m on m.org_id = o.id where o.id = $1 and m.user_id = $2', [id, u.id])
  if (!o) throw notFound('Organisasi')
  if (!roles.includes(o.role)) throw new Fail(403, 'tidak_berhak', 'Peranmu di organisasi ini tidak bisa melakukan itu.')
  return o
}
export const uuid = (s: string) => { if (!z.uuid().safeParse(s).success) throw notFound(); return s }
const LABEL: Record<string, string> = { admin: 'Admin', petugas: 'Petugas', auditor: 'Auditor', pemegang: 'Pemegang', pengelola: 'Pengelola' }
/** Nama samaran untuk jejak audit: tetap sama untuk orang yang sama, tanpa nama asli. */
export const alias = (role: string, id: string) => `${LABEL[role] ?? role} ${sha256(id).toString('hex').slice(0, 6).toUpperCase()}`

export function ip(c: Ctx) {
  // Dihitung dari belakang: bagian depan bisa diisi sendiri oleh pengirim
  if (config.trustProxy) { const f = c.req.header('x-forwarded-for')?.split(',').at(-config.trustProxy)?.trim(); if (f) return f }
  try { return getConnInfo(c).remote.address ?? 'lokal' } catch { return 'lokal' }
}
export async function limit(db: Db, name: string, who: string, max: number, secs: number) {
  const key = name + ':' + sha256(config.indexKey, who).toString('base64url'), bucket = Math.floor(Date.now() / 1000 / secs)
  const [r] = await db.q<{ count: number }>('insert into rate_limits (key, bucket, count, expires_at) values ($1, $2, 1, now() + make_interval(secs => $3)) on conflict (key, bucket) do update set count = rate_limits.count + 1 returning count', [key, bucket, secs * 2])
  if (r.count > max) throw new Fail(429, 'terlalu_sering', 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.')
}
