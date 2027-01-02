import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { after, test } from 'node:test'
import { clean } from '../src/bersih.ts'
import { config } from '../src/config.ts'
import { Busy, hashPassword, sha256 } from '../src/crypto.ts'
import { ip } from '../src/http.ts'
import { rewrapAll } from '../src/kunci.ts'
import { inclusion, verifyLog } from '../src/log.ts'
import { checkProof, rootOf } from '../src/merkle.ts'
import { createApp } from '../src/app.ts'
import { sendQueued, testInbox } from '../src/mail.ts'
import { inlineJobs, stopWorkers, wake, worker } from '../src/pekerja.ts'
import { parseQris, readSite } from '../src/situs.ts'
import { TERMS } from '../src/ketentuan.ts'
import { PW, world } from './bantu.ts'

const w = await world(), A = await w.issuer('kuat'), nara = await w.signUp('nara@kuat.id', 'Nara Wibisana')
after(() => w.db.close())
const q = w.db.q, reset = () => q('delete from rate_limits')

test('log bertahap: akar, bukti, dan checkpoint sama dengan hitungan penuh', async () => {
  for (let i = 0; i < 13; i++) { await reset(); await A.give('nara@kuat.id'); if (i % 3 === 0) await w.seal() }
  await w.seal(); const leaves = (await q<{ hash: Uint8Array }>('select hash from log_leaves order by idx')).map((l) => l.hash), cps = await q<{ size: number; root: Uint8Array }>('select size, root from log_checkpoints order by size')
  assert.ok(cps.length >= 4); for (const c of cps) assert.deepEqual(Buffer.from(c.root), rootOf(leaves, 0, c.size))
  for (const c of cps) for (let i = 0; i < c.size; i++) { const p = await inclusion(q, leaves[i], i, c.size); assert.equal(p.state, 'included'); if (p.state === 'included') { assert.ok(checkProof(leaves[i], i, c.size, p.proof, c.root)); assert.ok(!checkProof(leaves[i], i + 1, c.size, p.proof, c.root)) } }
  assert.equal((await inclusion(q, sha256('tidak pernah terbit'))).state, 'missing'); assert.equal((await inclusion(q, leaves[0], 1)).state, 'missing'); assert.equal((await verifyLog(q)).brokenAt, null)
})
test('simpul log yang diubah langsung ketahuan', async () => {
  await assert.rejects(q('update log_nodes set hash = hash')); await assert.rejects(q('truncate log_nodes'))
  const id = (await q<{ id: string }>('select id from credentials where leaf_idx = 2'))[0].id
  await w.db.exec("alter table log_nodes disable trigger nodes_tetap; update log_nodes set hash = sha256('palsu') where level = 1 and idx = 0; alter table log_nodes enable trigger nodes_tetap")
  await reset(); assert.equal((await w.client().post('/verify', { code: id })).data.result, 'tampered'); assert.notEqual((await verifyLog(q)).brokenAt, null)
  await w.db.exec("alter table log_nodes disable trigger nodes_tetap; update log_nodes set hash = (select sha256('\\x01'::bytea || a.hash || b.hash) from log_nodes a, log_nodes b where a.level = 0 and a.idx = 0 and b.level = 0 and b.idx = 1) where level = 1 and idx = 0; alter table log_nodes enable trigger nodes_tetap")
  assert.equal((await verifyLog(q)).brokenAt, null)
})
test('ganti kata sandi: sesi lain keluar, token lama mati', async () => {
  const a = await w.signUp('ganti@kuat.id', 'Ganti Sandi'), b = w.client(); await b.post('/auth/login', { email: 'ganti@kuat.id', password: PW }); const old = a.cookie()
  assert.equal((await a.post('/auth/password', { current: 'salah', password: 'Layar-Baru-7310' })).status, 403); assert.equal((await a.post('/auth/password', { current: PW, password: 'pendek' })).status, 422)
  assert.equal((await a.post('/auth/password', { current: PW, password: 'Layar-Baru-7310' })).status, 200); assert.ok((await a.get('/auth/me')).data.user); assert.equal((await b.get('/auth/me')).data.user, null)
  const c = w.client(); c.setCookie(old); assert.equal((await c.get('/auth/me')).data.user, null); assert.equal((await w.client().post('/auth/login', { email: 'ganti@kuat.id', password: PW })).status, 401)
})
test('hapus akun: pemegang bisa, pengurus organisasi tidak, dan dompet kembali saat daftar lagi', async () => {
  const { data: c } = await A.give('pergi@kuat.id'), a = await w.signUp('pergi@kuat.id', 'Akan Pergi'); await a.post('/wallet/presentations', { credentialId: c.id, audience: 'Siapa', purpose: 'Apa saja', keys: [], days: 1 })
  await A.c.post('/auth/confirm', { password: PW }); assert.equal((await A.c.post('/auth/delete')).data.error.code, 'masih_dipakai')
  assert.equal((await a.post('/auth/delete')).status, 200); assert.equal((await a.get('/wallet')).status, 401); assert.equal((await q("select 1 from users where email = 'pergi@kuat.id'")).length, 0)
  const b = await w.signUp('pergi@kuat.id', 'Kembali Lagi'); assert.deepEqual((await b.get('/wallet')).data.credentials.map((x: any) => x.id), [c.id])
})
test('salah sandi dari alamat lain tidak mengunci pemilik akun', async () => {
  await reset(); config.trustProxy = 1
  try {
    const from = (x: string) => ({ 'x-forwarded-for': x }); let last = 0
    for (let i = 0; i < 12; i++) last = (await w.client().post('/auth/login', { email: 'nara@kuat.id', password: 'salah-' + i }, from('203.0.113.9'))).status
    assert.equal(last, 429); assert.equal((await w.client().post('/auth/login', { email: 'nara@kuat.id', password: PW }, from('198.51.100.7'))).status, 200)
  } finally { config.trustProxy = 0; await reset() }
})
test('alamat pengirim: bagian yang bisa dipalsukan diabaikan', () => {
  const c = (v?: string) => ({ req: { header: () => v }, env: {} }) as never
  try { config.trustProxy = 0; assert.equal(ip(c('1.1.1.1')), 'lokal'); config.trustProxy = 1; assert.equal(ip(c('6.6.6.6, 9.9.9.9')), '9.9.9.9'); config.trustProxy = 2; assert.equal(ip(c('palsu, 9.9.9.9, 10.0.0.1')), '9.9.9.9'); assert.equal(ip(c('10.0.0.1')), 'lokal') } finally { config.trustProxy = 0 }
})
test('banjir hitungan kata sandi ditolak, bukan menghabiskan memori', async () => {
  const r = await Promise.allSettled(Array.from({ length: 80 }, () => hashPassword('x'))), no = r.filter((x) => x.status === 'rejected'); assert.ok(no.length > 20 && r.length - no.length >= 40); assert.ok(no.every((x) => x.reason instanceof Busy)); await hashPassword('pulih')
})
test('putar kunci induk: semua data disegel ulang dan tetap terbaca', async () => {
  const old = [...config.masterKeys]; config.masterKeys.clear(); config.masterKeys.set('baru', Buffer.alloc(32, 7)); for (const [k, v] of old) config.masterKeys.set(k, v)
  const n = await rewrapAll(w.db); assert.ok(n['credentials.payload_enc'] > 5 && n['issuer_keys.private_enc'] >= 1); assert.ok(Object.values(await rewrapAll(w.db)).every((x) => x === 0), 'aman diulang')
  for (const [k] of old) config.masterKeys.delete(k); assert.ok((await nara.get('/wallet')).data.credentials[0].claims[0].value); assert.equal((await A.give('nara@kuat.id')).status, 201)
})
test('masa simpan: yang kedaluwarsa dihapus, yang masih berlaku tetap', async () => {
  await reset(); const { data: c } = await A.give('nara@kuat.id'); for (let i = 0; i < 2; i++) await nara.post('/wallet/presentations', { credentialId: c.id, audience: 'Siapa', purpose: 'Apa saja', keys: [], days: 1 })
  await q("update presentations set expires_at = now() - interval '91 days' where id = (select id from presentations order by created_at limit 1)"); await w.client().post('/auth/register', { email: 'hantu@kuat.id', name: 'Tak Jadi', password: PW, terms: TERMS }); await q("update users set created_at = now() - interval '31 days' where email in ('hantu@kuat.id', 'nara@kuat.id')")
  const g = await clean(w.db); assert.equal(g.presentations, 1); assert.equal(g.users, 1); assert.ok((await nara.get('/auth/me')).data.user)
})
test('asal permintaan, jenis isi, ukuran, dan header keamanan', async () => {
  const raw = (h: Record<string, string>, body = '{}') => w.app.request('/api/auth/login', { method: 'POST', headers: h, body })
  assert.equal((await raw({ 'content-type': 'application/json', origin: 'https://jahat.id' })).status, 403); assert.equal((await raw({ 'content-type': 'application/json' })).status, 403); assert.equal((await raw({ 'content-type': 'text/plain', origin: config.origin })).status, 415); assert.equal((await raw({ 'content-type': 'application/json', origin: config.origin }, 'x'.repeat(70_000))).status, 413); assert.equal((await raw({ 'content-type': 'application/json', origin: config.origin }, '{rusak')).status, 400)
  const r = await w.app.request('/api/auth/me'); assert.equal(r.headers.get('access-control-allow-origin'), null, 'API bersesi tidak dibuka untuk situs lain'); assert.match(r.headers.get('content-security-policy')!, /script-src 'self';/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.equal(r.headers.get('cache-control'), 'no-store')
})

/* Kontak dan dukungan */
const tlv = (t: string, v: string) => t + String(v.length).padStart(2, '0') + v
const qris = (o: Record<string, string> = {}) => {
  const f = { '00': '01', '01': '11', '26': '0016ID.CO.CONTOH.WWW', '52': '8398', '53': '360', '58': 'ID', '59': 'CONTOH UJI', '60': 'JAKARTA', ...o }, s = Object.entries(f).sort(([a], [b]) => +a - +b).map(([t, v]) => tlv(t, v)).join('') + '6304'
  let c = 0xffff; for (const b of Buffer.from(s)) { c ^= b << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff }
  return s + c.toString(16).toUpperCase().padStart(4, '0')
}
const ADDR = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', USDC = '0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359' // vektor uji EIP-55
test('tanpa pengaturan: hanya repositori resmi, dukungan mati, tidak ada data karangan', async () => {
  const { site, problems } = readSite({}); assert.deepEqual(site, { contact: [{ kind: 'repo', value: 'ByteBreakerGhost-69/VerityChain', url: 'https://github.com/ByteBreakerGhost-69/VerityChain' }], donate: { crypto: null, qris: null, gopay: null } }); assert.deepEqual(problems, [])
  const r = await w.app.request('/api/site'); assert.equal(r.status, 200); assert.equal((await w.app.request('/.well-known/security.txt')).status, 404)
})
test('kontak: yang benar tampil, yang berbahaya atau salah dimatikan', () => {
  const ok = readSite({ CONTACT_WHATSAPP: '+62 812-0000-0000', CONTACT_WHATSAPP_TEXT: 'Halo & salam', CONTACT_WECHAT_ID: 'contoh_uji', CONTACT_WECHAT_QR: 'https://u.wechat.com/contoh', CONTACT_TELEGRAM: '@contoh_uji', CONTACT_TELEGRAM_GROUP: 'https://t.me/+AbCdEf', CONTACT_EMAIL: 'halo@contoh.id', CONTACT_GITHUB: 'contoh', CONTACT_LINKEDIN: 'https://www.linkedin.com/in/contoh/' })
  assert.deepEqual(ok.problems, []); const at = (k: string) => ok.site.contact.find((c) => c.kind === k); assert.equal(at('whatsapp')!.url, 'https://wa.me/6281200000000?text=Halo%20%26%20salam'); assert.equal(at('wechat')!.url, null); assert.equal(at('telegram')!.url, 'https://t.me/contoh_uji'); assert.equal(at('email')!.url, 'mailto:halo@contoh.id')
  const bad = readSite({ CONTACT_WHATSAPP: '0812', CONTACT_TELEGRAM: 'https://t.me.jahat.id/x', CONTACT_TELEGRAM_CHANNEL: 'http://t.me/x', CONTACT_EMAIL: 'a@b.id?bcc=x@y.id', CONTACT_GITHUB: '../x', CONTACT_LINKEDIN: 'javascript:alert(1)', CONTACT_WECHAT_ID: 'x"y' }); assert.equal(bad.site.contact.length, 1); assert.equal(bad.problems.length, 7)
  for (const u of ['https://linkedin.com@jahat.id/in/x', 'https://jahatlinkedin.com/in/x', 'https://linkedin.com:444/in/x', 'data:text/html,x', 'https://linkedin.com/redir?url=x']) assert.equal(readSite({ CONTACT_LINKEDIN: u }).problems.length, 1, u)
})
test('dukungan kripto: alamat, jaringan, dan aset harus lengkap dan benar', () => {
  const d = (o: Record<string, string>) => { const r = readSite({ DONATE_CRYPTO_ADDRESS: ADDR, DONATE_CHAIN_ID: '8453', DONATE_ASSET: 'ETH', ...o }); return [r.site.donate.crypto, r.problems.length] as const }
  assert.deepEqual(d({}), [{ address: ADDR, chainId: 8453, network: 'Base', asset: 'ETH', token: null, explorer: 'https://basescan.org/address/' + ADDR }, 0]); assert.equal(d({ DONATE_ASSET: 'USDC', DONATE_TOKEN: USDC })[0]!.token, USDC)
  for (const o of [{ DONATE_CRYPTO_ADDRESS: '' }, { DONATE_CRYPTO_ADDRESS: '0x1234' }, { DONATE_CRYPTO_ADDRESS: ADDR.toLowerCase() }, { DONATE_CRYPTO_ADDRESS: ADDR.replace('5aA', '5AA') }, { DONATE_CRYPTO_ADDRESS: '0x' + '0'.repeat(40) }, { DONATE_CHAIN_ID: '84532' }, { DONATE_CHAIN_ID: '11155111' }, { DONATE_CHAIN_ID: '' }, { DONATE_CHAIN_ID: 'base' }, { DONATE_ASSET: 'USDC' }, { DONATE_TOKEN: USDC }, { DONATE_ASSET: 'USDC', DONATE_TOKEN: '0xsalah' }]) assert.deepEqual(d(o as never), [null, 1], JSON.stringify(o))
})
test('GoPay dan QRIS: hanya kode statis asli Indonesia dan domain resmi', () => {
  assert.deepEqual(parseQris(qris()), { payload: qris(), merchant: 'CONTOH UJI', city: 'JAKARTA' })
  for (const s of [qris({ '01': '12' }), qris({ '53': '840' }), qris({ '58': 'SG' }), qris().replace('CONTOH UJI', 'PENIPU UJI'), qris().slice(0, -1), 'halo', '00']) assert.equal(readSite({ DONATE_QRIS: s }).site.donate.qris, null, s)
  assert.equal(readSite({ DONATE_GOPAY_URL: 'https://app.gopay.co.id/NF8p/x' }).problems.length, 0); for (const u of ['http://gopay.co.id/x', 'https://gopay.co.id.jahat.id/x', 'https://gopay-id.com/x', 'javascript:1']) assert.equal(readSite({ DONATE_GOPAY_URL: u }).site.donate.gopay, null, u)
})
test('tidak ada jalan untuk menandai dukungan sebagai lunas', async () => {
  for (const p of ['/api/donate', '/api/donations', '/api/payments', '/api/payment/notification', '/api/site']) { const r = await w.app.request(p, { method: 'POST', headers: { origin: config.origin, 'content-type': 'application/json' }, body: JSON.stringify({ status: 'settlement', amount: 1e6 }) }); assert.equal(r.status, 404, p) }
  assert.ok(!(await q<{ t: string }>("select table_name as t from information_schema.tables where table_schema = 'public'")).some((x) => /donat|payment|bayar/.test(x.t)))
})
test('produksi menolak jalan dengan pengaturan yang kurang aman', () => {
  const K = Buffer.alloc(32, 1).toString('base64'), good = { NODE_ENV: 'production', DATABASE_URL: 'postgres://x', MASTER_KEYS: 'k:' + K, INDEX_KEY: K, BREVO_API_KEY: 'uji', MAIL_FROM: 'VerityChain <halo@contoh.id>', APP_ORIGIN: 'https://contoh.id' }
  const run = (o: Record<string, string>) => spawnSync(process.execPath, ['-e', "import('./src/config.ts').then(()=>console.log('jalan'),e=>{console.error(e.message);process.exit(1)})"], { cwd: path.resolve(import.meta.dirname, '..'), env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...good, ...o } as never, encoding: 'utf8' })
  for (const o of [{}, { MASTER_KEYS: K }, { BREVO_API_KEY: '', MAIL_FROM: '', MAIL_PAUSED: '1' }] as Record<string, string>[]) assert.match(run(o).stdout, /jalan/, JSON.stringify(o)); for (const [o, why] of [[{ APP_ORIGIN: 'http://contoh.id' }, /https/], [{ MASTER_KEYS: '' }, /MASTER_KEYS/], [{ INDEX_KEY: '' }, /INDEX_KEY/], [{ BREVO_API_KEY: '' }, /BREVO/], [{ MAIL_FROM: '' }, /MAIL_FROM/], [{ MASTER_KEYS: 'k:cGVuZGVr' }, /32 byte/], [{ CHAIN_ID: '84532' }, /belum lengkap/]] as const) { const r = run(o as never); assert.equal(r.status, 1, JSON.stringify(o)); assert.match(r.stderr, why) }
})
test('tanpa penyedia surel: pendaftaran ditutup terus terang, masuk tetap bisa, surel menunggu di antrean', async () => {
  await reset(); await w.db.q('delete from mail_queue'); config.mailReady = false
  try {
    const c = w.client(); assert.equal((await c.get('/site')).data.signup, false)
    for (const [p, b] of [['/auth/register', { email: 'baru@kuat.id', name: 'Orang Baru', password: PW, terms: TERMS }], ['/auth/forgot', { email: 'nara@kuat.id' }]] as const) { const r = await c.post(p, b); assert.equal(r.status, 503, p); assert.equal(r.data.error.code, 'surel_belum_siap') }
    assert.equal((await q("select 1 from users where email = 'baru@kuat.id'")).length, 0); assert.equal((await c.post('/auth/login', { email: 'nara@kuat.id', password: PW })).status, 200)
    assert.equal((await A.give('nara@kuat.id')).status, 201); assert.equal(await sendQueued(w.db), false); assert.deepEqual((await q('select attempts from mail_queue')).map((x) => x.attempts), [0])
  } finally { config.mailReady = true }
  await sendQueued(w.db); assert.equal((await q('select 1 from mail_queue')).length, 0)
})
test('pekerja melambat saat sepi dan bangun saat ada pekerjaan', async () => {
  let runs = 0, todo = 0; const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  void worker('uji', 1, 64, async () => { runs++; if (!todo) return false; todo--; return true }, 10)
  await wait(900); const idle = runs; assert.ok(idle >= 4 && idle <= 8, `jeda berlipat, bukan tetap: ${idle}`)
  todo = 3; wake('uji'); for (let i = 0; i < 100 && todo; i++) await wait(50); assert.equal(todo, 0); stopWorkers(); await wait(50); const end = runs; wake('uji'); await wait(100); assert.equal(runs, end)
})
test('kontak resmi pemilik diterima apa adanya', () => {
  const { site, problems } = readSite({ CONTACT_WHATSAPP: '6287724256442', CONTACT_WHATSAPP_TEXT: '', CONTACT_WECHAT_ID: 'wxid_47ixv1adqcc522', CONTACT_WECHAT_QR: '', CONTACT_TELEGRAM: '@Liang_zhe_ming', CONTACT_EMAIL: 'yasyfinance.9@gmail.com', CONTACT_EMAIL_SECURITY: '', CONTACT_GITHUB: 'ByteBreakerGhost-69', CONTACT_LINKEDIN: 'https://www.linkedin.com/in/maulana-yasyfa-u-al-azhiim-yudho-leksono-95649a376' })
  assert.deepEqual(problems, []); assert.deepEqual(site.contact.map((c) => [c.kind, c.url ?? c.value]), [
    ['whatsapp', 'https://wa.me/6287724256442'], ['wechat', 'wxid_47ixv1adqcc522'], ['telegram', 'https://t.me/Liang_zhe_ming'], ['email', 'mailto:yasyfinance.9@gmail.com'], ['repo', 'https://github.com/ByteBreakerGhost-69/VerityChain'], ['github', 'https://github.com/ByteBreakerGhost-69'], ['linkedin', 'https://www.linkedin.com/in/maulana-yasyfa-u-al-azhiim-yudho-leksono-95649a376']])
})
test('hosting yang membekukan server: surel dan checkpoint selesai di dalam permintaan, tanpa membocorkan akun', async () => {
  await sendQueued(w.db); await w.seal(); await reset(); let sent = 0; const settle = inlineJobs({ surel: { every: 1e9, run: async () => { sent++; await wait(1200); return sendQueued(w.db) } }, checkpoint: { every: 1e9, run: () => w.seal() } }), wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const app = createApp(w.db, settle), call = async (p: string, b: unknown, cookie = '') => { const t = performance.now(), r = await app.request('/api' + p, { method: 'POST', headers: { origin: config.origin, 'content-type': 'application/json', cookie, 'idempotency-key': 'kunci-inline-00000001' }, body: JSON.stringify(b) }); return { status: r.status, ms: performance.now() - t } }
  await call('/verify', { code: 'VC-AAAA-BBBB' }); const before = sent, n = testInbox.length
  const ada = await call('/auth/forgot', { email: 'nara@kuat.id' }), tidak = await call('/auth/forgot', { email: 'tidak-ada@kuat.id' }); assert.equal(ada.status, 202); assert.equal(tidak.status, 202)
  assert.equal(testInbox.length, n + 1, 'surel sudah terkirim saat jawaban diterima'); assert.equal(sent, before + 1); assert.ok(Math.abs(ada.ms - tidak.ms) < 1000 && Math.min(ada.ms, tidak.ms) > 2400, `surel 1,2 detik tidak boleh terlihat dari lama jawaban: ${ada.ms} ${tidak.ms}`)
  assert.equal((await call(`/orgs/${A.org}/credentials`, { templateId: A.template.id, email: 'nara@kuat.id', values: { nama: 'Nara', bidang: 'Uji' } }, A.c.cookie())).status, 201)
  const [{ n: leaves }] = await q<{ n: number }>('select count(*)::int as n from log_leaves'), [{ n: cp }] = await q<{ n: number }>('select max(size) as n from log_checkpoints'); assert.equal(cp, leaves, 'langsung tercatat')
})
