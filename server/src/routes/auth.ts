import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { config, PROD } from '../config.ts'
import { blind, checkPassword, hashPassword, newToken, sha256 } from '../crypto.ts'
import type { Db, Q } from '../db.ts'
import { alias, body, confirmed, type Ctx, type Env, Fail, ip, limit, notFound, user, type User, uuid } from '../http.ts'
import { needMail, queueMail } from '../mail.ts'
import { type Lang, langOf, SURAT } from '../surat.ts'

const COOKIE = PROD ? '__Host-vc' : 'vc'
const DAYS = 7, IDLE_HOURS = 24
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Tulis alamat surel yang benar.'))
const WEAK = ['password', 'katasandi', 'qwerty', '12345', 'veritychain', 'indonesia', 'bismillah']
const password = z.string().min(10, 'Minimal 10 karakter.').max(200, 'Terlalu panjang.').refine((p) => new Set(p).size >= 5 && !WEAK.some((w) => p.toLowerCase().replace(/[^a-z0-9]/g, '').replace(w, '').length < 4), 'Kata sandi ini terlalu mudah ditebak.')
const name = z.string().trim().min(2, 'Tulis nama lengkapmu.').max(120, 'Nama terlalu panjang.')

export async function loadUser(db: Db, c: Ctx): Promise<User | null> {
  const t = getCookie(c, COOKIE)
  if (!t) return null
  const [s] = await db.q<{ sid: string; confirmed_at: Date; stale: boolean; id: string; email: string; name: string; platform_admin: boolean }>(
    `select s.id as sid, s.confirmed_at, s.last_seen_at < now() - interval '5 minutes' as stale, u.id, u.email, u.name, u.platform_admin from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and s.last_seen_at > now() - make_interval(hours => $2) and u.disabled_at is null`, [sha256(t), IDLE_HOURS])
  if (!s) return null
  if (s.stale) await db.q('update sessions set last_seen_at = now() where id = $1', [s.sid])
  return { id: s.id, email: s.email, name: s.name, platformAdmin: s.platform_admin, sessionId: s.sid, confirmedAt: s.confirmed_at }
}
async function openSession(q: Q, c: Ctx, userId: string) {
  const t = newToken()
  await q('insert into sessions (id, token_hash, user_id, expires_at, agent) values ($1, $2, $3, now() + make_interval(days => $4), $5)', [randomUUID(), sha256(t), userId, DAYS, (c.req.header('user-agent') ?? '').slice(0, 200)])
  setCookie(c, COOKIE, t, { httpOnly: true, secure: PROD, sameSite: 'Lax', path: '/', maxAge: DAYS * 86400 })
}
async function emailToken(q: Q, userId: string, kind: 'verify' | 'reset', hours: number) {
  const t = newToken()
  await q('delete from email_tokens where user_id = $1 and kind = $2', [userId, kind])
  await q('insert into email_tokens (token_hash, user_id, kind, expires_at) values ($1, $2, $3, now() + make_interval(hours => $4))', [sha256(t), userId, kind, hours])
  // Token di belakang # tidak pernah terkirim ke server atau tercatat di log
  return `${config.origin}/#/${kind === 'verify' ? 'konfirmasi-surel' : 'atur-sandi'}?token=${t}`
}
const useToken = async (q: Q, token: string, kind: string) => {
  const [r] = await q<{ user_id: string }>('update email_tokens set used_at = now() where token_hash = $1 and kind = $2 and used_at is null and expires_at > now() returning user_id', [sha256(token), kind])
  if (!r) throw new Fail(400, 'tautan_kedaluwarsa', 'Tautan ini sudah dipakai atau kedaluwarsa. Minta tautan baru.')
  return r.user_id
}
/** Kredensial yang dikirim ke surel ini sebelum akunnya ada, sekarang masuk ke dompetnya. */
export const claimCredentials = (q: Q, userId: string, mail: string) => q('update credentials set subject_user_id = $1 where subject_user_id is null and subject_email_idx = $2', [userId, blind('email', mail)])

export async function profile(q: Q, u: User) {
  const orgs = await q('select o.id, o.name, o.slug, o.state, m.role from memberships m join orgs o on o.id = m.org_id where m.user_id = $1 order by o.name', [u.id])
  return { id: u.id, email: u.email, name: u.name, platformAdmin: u.platformAdmin, orgs }
}

export const authRoutes = (db: Db) => new Hono<Env>()
  .post('/register', async (c) => {
    const b = await body(c, z.object({ email, name, password })); needMail()
    await limit(db, 'daftar', ip(c), 10, 3600)
    const hash = await hashPassword(b.password), lang = langOf(c)
    await db.tx(async (q) => {
      const [old] = await q<{ id: string; name: string; lang: Lang; email_verified_at: Date | null }>('select id, name, lang, email_verified_at from users where email = $1', [b.email])
      if (old?.email_verified_at) return queueMail(q, { to: b.email, lang: old.lang, ...SURAT[old.lang].exists(old.name, `${config.origin}/#/masuk`) })
      const id = old?.id ?? randomUUID()
      // Selama surel belum terbukti, pendaftaran terbaru yang berlaku
      if (old) await q('update users set name = $2, password_hash = $3, lang = $4 where id = $1', [id, b.name, hash, lang])
      else await q('insert into users (id, email, name, password_hash, lang) values ($1, $2, $3, $4, $5) on conflict (email) do nothing', [id, b.email, b.name, hash, lang])
      if (!old && !(await q('select 1 from users where id = $1', [id])).length) return
      await queueMail(q, { to: b.email, lang, ...SURAT[lang].confirm(await emailToken(q, id, 'verify', 24), b.name) })
    })
    // Jawaban sama untuk surel baru dan lama, supaya daftar pengguna tidak bisa ditebak
    return c.json({ ok: true }, 202)
  })
  .post('/verify', async (c) => {
    const b = await body(c, z.object({ token: z.string().max(200), password: z.string().max(200) }))
    await limit(db, 'token', ip(c), 30, 900)
    await db.tx(async (q) => {
      const id = await useToken(q, b.token, 'verify')
      const [u] = await q<{ email: string; password_hash: string }>('select email, password_hash from users where id = $1 for update', [id])
      // Tanpa ini, orang lain bisa mendaftarkan surelmu lalu menunggumu mengaktifkannya dengan kata sandi mereka
      if (!(await checkPassword(b.password, u.password_hash))) throw new Fail(403, 'sandi_salah', 'Kata sandi tidak cocok dengan pendaftaran ini. Kalau bukan kamu yang mendaftar, daftar ulang dengan surel ini.')
      await q('update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1', [id])
      await claimCredentials(q, id, u.email)
      await openSession(q, c, id)
    })
    return c.json({ ok: true })
  })
  .post('/login', async (c) => {
    const b = await body(c, z.object({ email, password: z.string().max(200) }))
    await limit(db, 'masuk-ip', ip(c), 50, 900)
    // Ketat per alamat, longgar per akun: orang lain tidak bisa mengunci akunmu hanya dengan salah mengetik sandi berkali-kali
    await limit(db, 'masuk-akun', b.email + '\0' + ip(c), 10, 900); await limit(db, 'masuk-akun-semua', b.email, 100, 900)
    const [u] = await db.q<{ id: string; password_hash: string; email_verified_at: Date | null; disabled_at: Date | null }>('select id, password_hash, email_verified_at, disabled_at from users where email = $1', [b.email])
    if (!(await checkPassword(b.password, u?.password_hash)) || u.disabled_at) throw new Fail(401, 'salah_masuk', 'Surel atau kata sandi salah.')
    if (!u.email_verified_at) {
      needMail()
      await limit(db, 'kirim-ulang', b.email, 3, 3600)
      await db.tx(async (q) => queueMail(q, { to: b.email, lang: langOf(c), ...SURAT[langOf(c)].confirm(await emailToken(q, u.id, 'verify', 24)) }))
      throw new Fail(403, 'belum_konfirmasi', 'Surelmu belum dikonfirmasi. Kami sudah mengirim tautan baru.')
    }
    await openSession(db.q, c, u.id)
    return c.json({ ok: true })
  })
  .post('/logout', async (c) => {
    const u = c.get('user')
    if (u) await db.q('delete from sessions where id = $1', [u.sessionId])
    deleteCookie(c, COOKIE, { path: '/', secure: PROD })
    return c.json({ ok: true })
  })
  .post('/confirm', async (c) => {
    const u = user(c), b = await body(c, z.object({ password: z.string().max(200) }))
    await limit(db, 'konfirmasi', u.id, 10, 900)
    const [r] = await db.q<{ password_hash: string }>('select password_hash from users where id = $1', [u.id])
    if (!(await checkPassword(b.password, r.password_hash))) throw new Fail(403, 'sandi_salah', 'Kata sandi salah.')
    await db.q('update sessions set confirmed_at = now() where id = $1', [u.sessionId])
    return c.json({ ok: true })
  })
  .post('/forgot', async (c) => {
    const b = await body(c, z.object({ email })); needMail()
    await limit(db, 'lupa-ip', ip(c), 10, 3600); await limit(db, 'lupa-akun', b.email, 3, 3600)
    await db.tx(async (q) => {
      const [u] = await q<{ id: string; lang: Lang }>('select id, lang from users where email = $1 and email_verified_at is not null and disabled_at is null', [b.email])
      if (u) await queueMail(q, { to: b.email, lang: u.lang, ...SURAT[u.lang].reset(await emailToken(q, u.id, 'reset', 1)) })
    })
    return c.json({ ok: true }, 202)
  })
  .post('/reset', async (c) => {
    const b = await body(c, z.object({ token: z.string().max(200), password }))
    await limit(db, 'token', ip(c), 30, 900)
    const hash = await hashPassword(b.password)
    await db.tx(async (q) => {
      const id = await useToken(q, b.token, 'reset')
      await q('update users set password_hash = $2 where id = $1', [id, hash])
      await q('delete from sessions where user_id = $1', [id])
    })
    return c.json({ ok: true })
  })
  .post('/password', async (c) => {
    const u = user(c), b = await body(c, z.object({ current: z.string().max(200), password }))
    await limit(db, 'konfirmasi', u.id, 10, 900)
    const [r] = await db.q<{ password_hash: string }>('select password_hash from users where id = $1', [u.id])
    if (!(await checkPassword(b.current, r.password_hash))) throw new Fail(403, 'sandi_salah', 'Kata sandi salah.')
    const hash = await hashPassword(b.password)
    await db.tx(async (q) => {
      await q('update users set password_hash = $2 where id = $1', [u.id, hash])
      // Semua perangkat keluar, termasuk sesi ini; yang ini langsung mendapat token baru
      await q('delete from sessions where user_id = $1', [u.id]); await q("delete from email_tokens where user_id = $1 and kind = 'reset'", [u.id])
      await openSession(q, c, u.id)
    })
    return c.json({ ok: true })
  })
  /** Hapus akun pemegang. Kredensialnya tetap milik catatan penerbit, tetapi tidak lagi terhubung ke akun mana pun. */
  .post('/delete', async (c) => {
    const u = confirmed(c)
    await db.tx(async (q) => {
      const used = await q('select 1 as x from memberships where user_id = $1 union all select 1 from orgs where created_by = $1 union all select 1 from templates where created_by = $1 union all select 1 from credentials where issued_by = $1 limit 1', [u.id])
      if (used.length || u.platformAdmin) throw new Fail(409, 'masih_dipakai', 'Akun ini pernah mengelola organisasi, jadi jejaknya harus tetap ada. Hubungi pengelola situs untuk menutupnya.')
      await q('delete from presentations where user_id = $1', [u.id]); await q('update credentials set subject_user_id = null where subject_user_id = $1', [u.id])
      await q('delete from users where id = $1', [u.id])
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Menghapus akun', target: u.id, requestId: c.get('rid') })
    })
    deleteCookie(c, COOKIE, { path: '/', secure: PROD })
    return c.json({ ok: true })
  })
  // Bahasa antarmuka yang terakhir dipakai menentukan bahasa surel berikutnya
  .get('/me', async (c) => { const u = c.get('user'); if (u && c.req.header('x-lang')) await db.q('update users set lang = $2 where id = $1 and lang <> $2', [u.id, langOf(c)]); return c.json({ user: u ? await profile(db.q, u) : null }) })
  .get('/sessions', async (c) => {
    const u = user(c)
    const rows = await db.q<{ id: string; agent: string; created_at: Date; last_seen_at: Date }>('select id, agent, created_at, last_seen_at from sessions where user_id = $1 and expires_at > now() order by last_seen_at desc', [u.id])
    return c.json({ sessions: rows.map((s) => ({ id: s.id, agent: s.agent, createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === u.sessionId })) })
  })
  .delete('/sessions/:id', async (c) => {
    const u = user(c)
    if (!(await db.q('delete from sessions where id = $1 and user_id = $2 returning id', [uuid(c.req.param('id')), u.id])).length) throw notFound('Sesi')
    return c.json({ ok: true })
  })
