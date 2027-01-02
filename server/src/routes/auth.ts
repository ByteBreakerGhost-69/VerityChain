import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { config, PROD } from '../config.ts'
import { blind, checkPassword, hashPassword, newToken, sha256 } from '../crypto.ts'
import type { Db, Q } from '../db.ts'
import { alias, body, confirmed, type Ctx, type Env, Fail, ip, limit, notFound, user, type User, uuid } from '../http.ts'
import { present, SELECT, type CredentialRow } from '../credentials.ts'
import { TERMS } from '../ketentuan.ts'
import { needMail, notify, queueMail } from '../mail.ts'
import { checkCode, newRecovery, newSecret, base32, otpauth, sealSecret } from '../totp.ts'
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
  const [x] = await q<{ mfa: boolean; terms: string | null; left: number }>('select totp_at is not null as mfa, terms_version as terms, (select count(*)::int from recovery_codes where user_id = $1) as left from users where id = $1', [u.id])
  return { id: u.id, email: u.email, name: u.name, platformAdmin: u.platformAdmin, orgs, mfa: x.mfa, recoveryLeft: x.left, terms: x.terms === TERMS }
}

export const authRoutes = (db: Db) => new Hono<Env>()
  .post('/register', async (c) => {
    const b = await body(c, z.object({ email, name, password, terms: z.literal(TERMS, 'Baca lalu setujui ketentuan dan kebijakan privasi dulu.') })); needMail()
    await limit(db, 'daftar', ip(c), 10, 3600)
    // Berlaku sama untuk surel baru dan lama, jadi tidak membocorkan akun. Tanpa ini kotak masuk orang bisa dibanjiri dari banyak alamat
    await limit(db, 'daftar-surel', b.email, 5, 3600)
    const hash = await hashPassword(b.password), lang = langOf(c)
    await db.tx(async (q) => {
      const [old] = await q<{ id: string; name: string; lang: Lang; email_verified_at: Date | null }>('select id, name, lang, email_verified_at from users where email = $1', [b.email])
      if (old?.email_verified_at) return queueMail(q, { to: b.email, lang: old.lang, ...SURAT[old.lang].exists(old.name, `${config.origin}/#/masuk`) })
      const id = old?.id ?? randomUUID()
      // Selama surel belum terbukti, pendaftaran terbaru yang berlaku
      if (old) await q('update users set name = $2, password_hash = $3, lang = $4, terms_version = $5, terms_at = now() where id = $1', [id, b.name, hash, lang, TERMS])
      else await q('insert into users (id, email, name, password_hash, lang, terms_version, terms_at) values ($1, $2, $3, $4, $5, $6, now()) on conflict (email) do nothing', [id, b.email, b.name, hash, lang, TERMS])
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
    const b = await body(c, z.object({ email, password: z.string().max(200), code: z.string().max(20).optional() }))
    await limit(db, 'masuk-ip', ip(c), 50, 900)
    // Ketat per alamat, longgar per akun: orang lain tidak bisa mengunci akunmu hanya dengan salah mengetik sandi berkali-kali
    await limit(db, 'masuk-akun', b.email + '\0' + ip(c), 10, 900); await limit(db, 'masuk-akun-semua', b.email, 100, 900)
    const [u] = await db.q<{ id: string; password_hash: string; email_verified_at: Date | null; disabled_at: Date | null; totp_at: Date | null }>('select id, password_hash, email_verified_at, disabled_at, totp_at from users where email = $1', [b.email])
    if (!(await checkPassword(b.password, u?.password_hash)) || u.disabled_at) throw new Fail(401, 'salah_masuk', 'Surel atau kata sandi salah.')
    if (!u.email_verified_at) {
      needMail()
      await limit(db, 'kirim-ulang', b.email, 3, 3600)
      await db.tx(async (q) => queueMail(q, { to: b.email, lang: langOf(c), ...SURAT[langOf(c)].confirm(await emailToken(q, u.id, 'verify', 24)) }))
      throw new Fail(403, 'belum_konfirmasi', 'Surelmu belum dikonfirmasi. Kami sudah mengirim tautan baru.')
    }
    // Baru disebut setelah kata sandinya benar, jadi orang lain tidak tahu akun mana yang memakainya
    if (u.totp_at) { if (!b.code) throw new Fail(401, 'perlu_kode', 'Masukkan kode dari aplikasi autentikatormu.'); await checkCode(db, u.id, b.code) }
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
      await audit(q, { actorId: id, actor: alias('pemegang', id), action: 'Mengatur ulang kata sandi', target: id, requestId: c.get('rid') }); await notify(q, id, 'sandi')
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
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Mengganti kata sandi', target: u.id, requestId: c.get('rid') }); await notify(q, u.id, 'sandi')
    })
    return c.json({ ok: true })
  })
  /* Verifikasi dua langkah: siapkan, lalu aktifkan dengan satu kode yang benar supaya orang tidak terkunci karena salah pindai. */
  .post('/mfa/setup', async (c) => {
    const u = confirmed(c), s = newSecret()
    await limit(db, 'dua-langkah', u.id, 20, 3600)
    if (!(await db.q('update users set totp_enc = $2, totp_step = 0 where id = $1 and totp_at is null returning 1 as x', [u.id, sealSecret(s, u.id)])).length) throw new Fail(409, 'sudah_aktif', 'Verifikasi dua langkah sudah aktif.')
    return c.json({ secret: base32(s), uri: otpauth(s, u.email) })
  })
  .post('/mfa/enable', async (c) => {
    const u = confirmed(c), b = await body(c, z.object({ code: z.string().max(20) }))
    await checkCode(db, u.id, b.code, true)
    const recovery = await db.tx(async (q) => {
      if (!(await q('update users set totp_at = now() where id = $1 and totp_at is null and totp_enc is not null returning 1 as x', [u.id])).length) throw new Fail(409, 'sudah_aktif', 'Verifikasi dua langkah sudah aktif.')
      // Sesi lain dibuka tanpa langkah kedua, jadi harus masuk ulang
      await q('delete from sessions where user_id = $1 and id <> $2', [u.id, u.sessionId])
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Mengaktifkan verifikasi dua langkah', target: u.id, requestId: c.get('rid') }); await notify(q, u.id, 'dua-langkah-aktif')
      return newRecovery(q, u.id)
    })
    return c.json({ recovery })
  })
  .post('/mfa/disable', async (c) => {
    const u = confirmed(c), b = await body(c, z.object({ code: z.string().max(20) }))
    await checkCode(db, u.id, b.code)
    await db.tx(async (q) => {
      await q('update users set totp_enc = null, totp_at = null where id = $1', [u.id]); await q('delete from recovery_codes where user_id = $1', [u.id])
      await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Mematikan verifikasi dua langkah', target: u.id, requestId: c.get('rid') }); await notify(q, u.id, 'dua-langkah-mati')
    })
    return c.json({ ok: true })
  })
  .post('/terms', async (c) => {
    const u = user(c); await body(c, z.object({ version: z.literal(TERMS) }))
    await db.q('update users set terms_version = $2, terms_at = now() where id = $1', [u.id, TERMS])
    return c.json({ ok: true })
  })
  /** Hak memperbaiki data. Nama di kredensial tidak ikut berubah: itu pernyataan penerbitnya. */
  .post('/profile', async (c) => {
    const u = user(c), b = await body(c, z.object({ name }))
    await limit(db, 'profil', u.id, 10, 3600)
    await db.tx(async (q) => { await q('update users set name = $2 where id = $1', [u.id, b.name]); await audit(q, { actorId: u.id, actor: alias('pemegang', u.id), action: 'Mengubah nama akun', target: u.id, requestId: c.get('rid') }) })
    return c.json({ ok: true })
  })
  /** Hak akses dan pemindahan data: semua yang kami simpan tentang pemilik akun, dalam bentuk yang bisa dibaca mesin. */
  .post('/export', async (c) => {
    const u = confirmed(c)
    await limit(db, 'unduh-data', u.id, 5, 3600)
    const [[account], sessions, organizations, invites, rows, shares, activity] = await Promise.all([
      db.q('select id, email, name, lang, created_at, email_verified_at, terms_version, terms_at, totp_at as two_step_since from users where id = $1', [u.id]),
      db.q('select agent, created_at, last_seen_at, expires_at from sessions where user_id = $1', [u.id]),
      db.q('select o.name, m.role, m.created_at from memberships m join orgs o on o.id = m.org_id where m.user_id = $1', [u.id]),
      db.q('select o.name, i.role, i.expires_at, i.used_at from invites i join orgs o on o.id = i.org_id where i.email = $1', [u.email]),
      db.q<CredentialRow>(`${SELECT} where c.subject_user_id = $1 order by c.issued_at`, [u.id]),
      db.q('select credential_id, audience, purpose, claim_keys, created_at, expires_at, withdrawn_at, checks from presentations where user_id = $1 order by created_at', [u.id]),
      db.q('select at, action, target, ok from audit where actor_id = $1 order by seq', [u.id]),
    ])
    c.header('content-disposition', 'attachment; filename="veritychain-data.json"')
    return c.json({ exportedAt: new Date(), account, sessions, organizations, invites, credentials: await present(db.q, rows, true), shares, activity })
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
