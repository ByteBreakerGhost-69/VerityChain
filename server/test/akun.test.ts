import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { config } from '../src/config.ts'
import { TERMS } from '../src/ketentuan.ts'
import { PW, world } from './bantu.ts'

const w = await world()
after(() => w.db.close())

test('daftar, konfirmasi, masuk, keluar', async () => {
  const c = w.client()
  assert.equal((await c.post('/auth/register', { email: 'A@Uji.id', name: 'Ayu Lestari', password: PW, terms: TERMS })).status, 202)
  assert.equal((await c.post('/auth/login', { email: 'a@uji.id', password: PW })).data.error.code, 'belum_konfirmasi')
  const t = await w.token('a@uji.id')
  assert.equal((await c.post('/auth/verify', { token: t, password: 'bukan-sandinya' })).status, 403)
  assert.equal((await c.post('/auth/verify', { token: t, password: PW })).status, 200)
  assert.equal((await c.post('/auth/verify', { token: t, password: PW })).status, 400, 'token hanya sekali pakai')
  assert.equal((await c.get('/auth/me')).data.user.email, 'a@uji.id')
  const old = c.cookie(); await c.post('/auth/logout'); c.setCookie(old)
  assert.equal((await c.get('/auth/me')).data.user, null, 'cookie lama mati setelah keluar')
  const r = await c.post('/auth/login', { email: 'a@uji.id', password: PW })
  assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie')!, /HttpOnly/i); assert.match(r.headers.get('set-cookie')!, /SameSite=Lax/i)
})
test('pembajakan pendaftaran: pemilik surel tidak mengaktifkan sandi penyerang', async () => {
  const bad = w.client(), good = w.client()
  await bad.post('/auth/register', { email: 'korban@uji.id', name: 'Penyerang', password: 'Sandi-Penyerang-1', terms: TERMS })
  const t = await w.token('korban@uji.id')
  assert.equal((await good.post('/auth/verify', { token: t, password: PW })).status, 403)
  await good.post('/auth/register', { email: 'korban@uji.id', name: 'Pemilik Asli', password: PW, terms: TERMS })
  assert.equal((await good.post('/auth/verify', { token: await w.token('korban@uji.id'), password: PW })).status, 200)
  assert.equal((await bad.post('/auth/login', { email: 'korban@uji.id', password: 'Sandi-Penyerang-1' })).status, 401)
})
test('surel yang sudah terdaftar tidak ketahuan dan tidak tertimpa', async () => {
  const c = w.client(), a = await c.post('/auth/register', { email: 'a@uji.id', name: 'Orang Lain', password: 'Sandi-Lain-Lagi-9', terms: TERMS }), b = await c.post('/auth/register', { email: 'baru@uji.id', name: 'Orang Baru', password: PW, terms: TERMS })
  assert.deepEqual([a.status, a.data], [b.status, b.data])
  assert.match((await w.mail('a@uji.id'))!.subject, /sudah punya akun/)
  assert.equal((await c.post('/auth/login', { email: 'a@uji.id', password: 'Sandi-Lain-Lagi-9' })).status, 401)
})
test('lupa sandi mematikan semua sesi', async () => {
  const c = w.client(); await c.post('/auth/login', { email: 'a@uji.id', password: PW })
  await c.post('/auth/forgot', { email: 'a@uji.id' }); const t = await w.token('a@uji.id')
  assert.equal((await w.client().post('/auth/reset', { token: t, password: 'pendek' })).status, 422)
  assert.equal((await w.client().post('/auth/reset', { token: t, password: 'Sandi-Baru-Banget-7' })).status, 200)
  assert.equal((await c.get('/auth/me')).data.user, null)
  assert.equal((await c.post('/auth/login', { email: 'a@uji.id', password: 'Sandi-Baru-Banget-7' })).status, 200)
})
test('CSRF, tipe isi, ukuran, dan sandi lemah ditolak', async () => {
  const c = w.client()
  assert.equal((await c.raw('POST', '/auth/login', {}, { origin: 'https://jahat.id' })).status, 403)
  assert.equal((await c.raw('POST', '/auth/login', {}, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await c.post('/auth/login', { email: 'a@uji.id', password: 'x'.repeat(70_000) })).status, 413)
  assert.ok((await c.post('/auth/register', { email: 'x@uji.id', name: 'Xaverius', password: 'password123', terms: TERMS })).data.error.fields.password)
  const r = await c.get('/auth/me'); assert.match(r.headers.get('content-security-policy')!, /script-src 'self'/); assert.equal(r.headers.get('cache-control'), 'no-store')
})
test('tebak sandi dibatasi', async () => {
  await w.signUp('tebak@uji.id', 'Target Tebak'); const c = w.client(), s: number[] = []
  for (let i = 0; i < 12; i++) s.push((await c.post('/auth/login', { email: 'tebak@uji.id', password: 'salah' + i })).status)
  assert.ok(s.includes(429)); assert.equal((await c.post('/auth/login', { email: 'tebak@uji.id', password: PW })).status, 429)
})
test('surel dikirim dengan tautan ke alamat resmi saja', async () => { assert.ok((await w.mail('tebak@uji.id'))!.text.includes(config.origin + '/#/konfirmasi-surel?token=')) })

test('surel mengikuti bahasa akun', async () => {
  const c = w.client(), h = { 'x-lang': 'en' }; await w.db.q('delete from rate_limits')
  await c.post('/auth/register', { email: 'mei@uji.id', name: 'Mei Lin', password: PW, terms: TERMS }, h)
  const m = (await w.mail('mei@uji.id'))!; assert.equal(m.subject, 'Confirm your email'); assert.match(m.text, /^Hello Mei Lin/); assert.equal(m.lang, 'en')
  await c.post('/auth/verify', { token: await w.token('mei@uji.id'), password: PW }, h)
  await c.raw('GET', '/auth/me', undefined, { 'x-lang': 'zh' }); await w.client().post('/auth/forgot', { email: 'mei@uji.id' }, h)
  assert.equal((await w.mail('mei@uji.id'))!.subject, '重置密码', 'bahasa terakhir yang dipakai di antarmuka')
  await c.raw('GET', '/auth/me', undefined, { 'x-lang': 'xx' }); assert.equal((await w.db.q<{ lang: string }>("select lang from users where email = 'mei@uji.id'"))[0].lang, 'id', 'bahasa tidak dikenal kembali ke Indonesia')
})
