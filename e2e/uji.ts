/**
 * Uji seluruh alur lewat browser sungguhan: npm test (tanpa jendela) atau npm run test:tampil (jendela terlihat).
 * Butuh: npm install di server/, contracts/, dan e2e/, serta npm run build di web/ dan contracts/.
 * Tanpa mengunduh Chromium, peramban yang sudah ada bisa dipakai: UJI_CHANNEL=msedge atau UJI_CHANNEL=chrome.
 * Server, database, dan rantai Hardhat dibuat sementara lalu dihapus. Data di server/data tidak disentuh.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import axe from 'axe-core'
import jsqr from 'jsqr'
import { type BrowserContextOptions, chromium, type Page } from 'playwright'

const ROOT = path.resolve(import.meta.dirname, '..'), SERVER = path.join(ROOT, 'server'), CONTRACTS = path.join(ROOT, 'contracts'), HASIL = path.join(import.meta.dirname, 'hasil')
const TAMPIL = process.argv.includes('--tampil'), PORT = 8899, WEB = `http://localhost:${PORT}`, RPC = 'http://127.0.0.1:18555', SANDI = 'Kapal-Senja-2048'
for (const [berkas, perintah] of [['web/dist/index.html', 'npm --prefix web run build'], ['contracts/artifacts/src/VerityAnchor.sol/VerityAnchor.json', 'npm --prefix contracts run build']]) {
  if (!existsSync(path.join(ROOT, berkas))) { console.error(`Belum dibangun. Jalankan dulu: ${perintah}`); process.exit(1) }
}
const DATA = mkdtempSync(path.join(os.tmpdir(), 'veritychain-e2e-')); mkdirSync(HASIL, { recursive: true })
// Dompet uji Hardhat yang diketahui umum. Hanya bernilai di rantai lokal 31337.
const { mnemonicToAccount } = createRequire(path.join(SERVER, 'package.json'))('viem/accounts')
const akun = (i: number) => mnemonicToAccount('test test test test test test test test test test test junk', { addressIndex: i })
const kunci = (a: { getHdKey(): { privateKey: Uint8Array } }) => '0x' + Buffer.from(a.getHdKey().privateKey).toString('hex')

const jsQR = jsqr as unknown as typeof jsqr.default
let lolos = 0, gagal = 0, server: ChildProcess | undefined
const ok = (nama: string, hasil: unknown = true) => { hasil ? lolos++ : gagal++; console.log(hasil ? '  LOLOS' : '  GAGAL', nama); if (!hasil && process.env.GITHUB_ACTIONS) console.log('::error::' + nama.replaceAll('%', '%25').replaceAll('\n', '%0A')) }
const bab = (judul: string) => console.log(`\n${judul}`)
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function tunggu(nama: string, cek: () => Promise<boolean>) { for (const batas = Date.now() + 120_000; Date.now() < batas; await jeda(150)) if (await cek().catch(() => false)) return; throw new Error(nama + ' tidak siap') }

const node = spawn(process.execPath, ['node_modules/hardhat/dist/src/cli.js', 'node', '--port', '18555'], { cwd: CONTRACTS, stdio: 'ignore' })
let env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'development', PORT: String(PORT), APP_ORIGIN: WEB, DATA_DIR: DATA, DATABASE_URL: '', SMTP_URL: '', OID4VCI: '1' }
/** QRIS statis buatan dengan kode pemeriksa yang benar. */
function qris(nama: string) {
  const s = Object.entries({ '00': '01', '01': '11', '26': '0016ID.CO.CONTOH.WWW', '52': '8398', '53': '360', '58': 'ID', '59': nama, '60': 'JAKARTA' }).sort(([a], [b]) => +a - +b).map(([t, v]) => t + String(v.length).padStart(2, '0') + v).join('') + '6304'
  let c = 0xffff; for (const b of Buffer.from(s)) { c ^= b << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff }
  return s + c.toString(16).toUpperCase().padStart(4, '0')
}
let sengajaMati = false // halaman yang menyegarkan diri saat server dimatikan oleh uji ini bukan galat
const nyala = async () => { server = spawn(process.execPath, ['src/main.ts'], { cwd: SERVER, env, stdio: ['ignore', 'ignore', 'inherit'] }); await tunggu('Server', async () => (await fetch(WEB + '/readyz')).ok); await jeda(300); sengajaMati = false }
const mati = async () => { sengajaMati = true; if (server && server.exitCode === null && server.signalCode === null) { const s = server; await new Promise((r) => { s.once('exit', r); s.kill() }) } }
const cli = (...args: string[]) => spawnSync(process.execPath, ['src/cli.ts', ...args], { cwd: SERVER, env, encoding: 'utf8' })
/** Ambil tautan dari surel pengembangan. Isinya token sekali pakai, jadi tidak pernah dicetak. */
async function tautan(kepada: string, pola: RegExp) {
  const dir = path.join(DATA, 'surel'); let hasil = ''
  await tunggu('Surel untuk ' + kepada, async () => { hasil = readdirSync(dir).sort().reverse().map((f) => readFileSync(path.join(dir, f), 'utf8')).find((t) => t.includes('Kepada: ' + kepada) && pola.test(t))?.match(pola)?.[0] ?? ''; return !!hasil })
  return hasil
}

const browser = await chromium.launch({ channel: process.env.UJI_CHANNEL, headless: !TAMPIL, slowMo: TAMPIL ? 250 : 0 }), galat = new Set<string>()
const buka = async (o: BrowserContextOptions = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', ...o })).newPage(); p.setDefaultTimeout(20_000)
  p.on('pageerror', (e) => galat.add(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text()) && !(sengajaMati && /ERR_CONNECTION_REFUSED/.test(m.text()))) galat.add(m.text()) })
  return p
}
const ke = (p: Page, rute: string) => p.goto(`${WEB}/#${rute}`)
const foto = async (p: Page, nama: string) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(HASIL, nama + '.png') }) }
/** Ganti bahasa lewat menu di bilah atas, seperti pengguna. */
const bahasa = async (p: Page, l: 'id' | 'en' | 'zh') => { await p.click('.langmenu .popbtn'); await p.click(`.langmenu [data-lang=${l}]`); await p.waitForFunction((x) => document.documentElement.lang.startsWith(x), l) }
/** TOTP dihitung sendiri di sini, bukan memakai kode server, supaya kesalahan di sana ketahuan. */
function totp(kunci: string, geser = 0) {
  const bit = [...kunci.replace(/\s/g, '')].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join(''), k = Buffer.from(bit.match(/.{8}/g)!.map((b) => parseInt(b, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + geser))
  const h = createHmac('sha1', k).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0')
}
/** Baca QR dari tangkapan layar, seperti kamera HP: kode yang terpotong atau terlalu rapat akan gagal. */
async function pindai(p: Page, s: string) {
  await p.waitForTimeout(900); const png = (await p.locator(s).screenshot()).toString('base64')
  const g = await p.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d')!; x.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: Array.from(x.getImageData(0, 0, i.width, i.height).data) } }, png)
  return jsQR(Uint8ClampedArray.from(g.d), g.w, g.h)?.data ?? ''
}
const lihat = (p: Page, s: string, timeout?: number) => p.waitForSelector(s, { timeout })
async function daftar(p: Page, nama: string, surel: string, akhir: string) {
  await ke(p, '/masuk?daftar=1'); await lihat(p, '.auth input[type=password]'); await p.getByLabel('Nama lengkap').fill(nama); await p.getByLabel('Surel').fill(surel); await p.getByLabel('Kata sandi').fill(SANDI); await p.check('#setuju'); await p.click('button[type=submit]'); await lihat(p, '.sent')
  const url = await tautan(surel, /http\S+konfirmasi-surel\?token=\S+/)
  if (TAMPIL) {
    // Jendela terlihat bisa direkam: konfirmasi lewat API supaya token tidak muncul di kolom alamat
    const r = await p.request.post(WEB + '/api/auth/verify', { headers: { origin: WEB }, data: { token: url.split('token=')[1], password: SANDI } }); if (!r.ok()) throw new Error('Konfirmasi surel gagal')
    await ke(p, '/dompet'); await p.reload(); return void (await lihat(p, akhir))
  }
  await p.goto(url); await p.getByLabel('Kata sandi').fill(SANDI); await p.click('button[type=submit]'); await lihat(p, akhir)
}

try {
  bab('1. Kontrak di rantai Hardhat lokal')
  await tunggu('Hardhat', async () => (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}' })).ok)
  const pasang = spawnSync(process.execPath, ['scripts/deploy.ts'], { cwd: CONTRACTS, input: kunci(akun(0)), encoding: 'utf8', env: { ...process.env, RPC_URL: RPC, CHAIN_ID: '31337', APP_ORIGIN: WEB, OWNER: akun(1).address, WRITER: akun(2).address } })
  const kontrak = pasang.stdout.match(/CHAIN_CONTRACT=(0x\w{40})/)?.[1]; if (!kontrak) throw new Error(pasang.stdout + pasang.stderr)
  ok('kontrak terpasang di rantai lokal 31337, bukan jaringan publik')
  env = { ...env, CHAIN_RPC_URL: RPC, CHAIN_ID: '31337', CHAIN_CONTRACT: kontrak, CHAIN_WRITER_KEY: kunci(akun(2)), CHAIN_NAME: 'Rantai lokal', CHAIN_EXPLORER: '', CHAIN_CONFIRMATIONS: '1', CHAIN_INTERVAL_MINUTES: '0' }
  await nyala()

  bab('2. Akun dan organisasi')
  const admin = await buka(), pengelola = await buka(), nara = await buka({ viewport: { width: 390, height: 844 }, hasTouch: true })
  await ke(admin, '/'); await lihat(admin, '.hero'); await admin.waitForTimeout(2600); await foto(admin, '01-beranda'); ok('beranda terbuka')
  await daftar(admin, 'Admin Lembaga', 'admin@contoh.id', 'text=Dompetmu masih kosong'); await daftar(pengelola, 'Pengelola Situs', 'pengelola@contoh.id', 'text=Dompetmu masih kosong'); ok('daftar dan konfirmasi surel')
  ok('perintah pengelola ditolak selama server hidup', /sedang dipakai/.test(cli('platform:grant', 'pengelola@contoh.id').stderr))
  await ke(admin, '/dukung'); await lihat(admin, 'h1:has-text("Dukung VerityChain")'); ok('dukungan tertutup selama pemilik belum mengisi tujuan', (await admin.locator('text=Belum dibuka.').count()) === 2 && !(await admin.locator('.qr').count())); await foto(admin, '13-dukung-tertutup')
  await ke(admin, '/kontak'); await lihat(admin, '.contacts'); ok('kontak: hanya repositori resmi, tanpa kanal karangan', (await admin.locator('.contacts li').count()) === 1)
  env = { ...env, CONTACT_WHATSAPP: '+62 812-0000-0000', CONTACT_WECHAT_ID: 'contoh_uji', CONTACT_WECHAT_QR: 'https://u.wechat.com/contoh', CONTACT_TELEGRAM: '@contoh_uji', CONTACT_EMAIL_SECURITY: 'aman@contoh.id', DONATE_CRYPTO_ADDRESS: '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', DONATE_CHAIN_ID: '8453', DONATE_ASSET: 'ETH', DONATE_QRIS: qris('CONTOH UJI') }
  await mati(); ok('beri akses pengelola', /Berhasil/.test(cli('platform:grant', 'pengelola@contoh.id').stdout)); await nyala()
  // Nilai contoh: alamat uji EIP-55 dan QRIS buatan, tidak menuju siapa pun
  await ke(admin, '/dukung'); await admin.reload(); await lihat(admin, '.qr'); ok('dukungan: jaringan, aset, alamat, dan nama penerima jelas', /Base \(8453\)/.test(await admin.innerText('main')) && /0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed/.test(await admin.innerText('main')) && /CONTOH UJI/.test(await admin.innerText('main')) && !/berhasil|lunas/i.test(await admin.innerText('main'))); await foto(admin, '14-dukung')
  await ke(admin, '/kontak'); await lihat(admin, '.contacts'); ok('kontak: tautan aman ke tujuan yang benar', (await admin.getAttribute('a[href^="https://wa.me/"]', 'rel'))?.includes('noopener') && (await admin.locator('.contacts li').count()) === 5); await foto(admin, '15-kontak'); await admin.getByRole('button', { name: 'Lihat WeChat' }).click(); await lihat(admin, 'dialog[open] .bigcode'); await admin.keyboard.press('Escape')
  await ke(admin, '/organisasi-baru'); await admin.getByLabel('Nama resmi').fill('Lembaga Uji Bahari'); await admin.click('button[type=submit]'); await lihat(admin, 'text=Sedang ditinjau'); ok('ajukan organisasi; sesi bertahan setelah server menyala ulang')
  await pengelola.reload(); await lihat(pengelola, '.who select'); await pengelola.selectOption('.who select', 'platform'); await lihat(pengelola, 'text=Lembaga Uji Bahari'); await pengelola.click('button:has-text("Setujui")'); await pengelola.getByLabel('Alasan').fill('Dokumen lengkap'); await pengelola.click('dialog[open] button[type=submit]'); await lihat(pengelola, 'text=Terverifikasi'); await foto(pengelola, '02-pengelolaan'); ok('pengelola menyetujui organisasi')

  bab('3. Templat dan penerbitan')
  await ke(admin, '/templat'); await admin.reload(); await admin.getByLabel('Nama templat').fill('Sertifikat Keahlian'); await admin.getByLabel('Masa berlaku').fill('24')
  for (const [i, nama] of [[1, 'Bidang keahlian'], [2, 'Skor ujian']] as const) { await admin.click('text=Tambah klaim'); await admin.locator('[aria-label="Nama klaim"]').nth(i).fill(nama) }
  await admin.locator('.fields li').nth(2).locator('.switch').nth(1).click(); await foto(admin, '03-templat'); await admin.click('text=Simpan templat'); await lihat(admin, '.toast'); ok('simpan templat')
  await ke(admin, '/terbitkan'); await admin.click('.choices button'); await admin.click('text=Lanjut isi klaim'); await admin.click('text=Lanjut tinjau'); ok('isian kosong ditolak', (await admin.locator('[aria-invalid=true]').count()) >= 2)
  await admin.getByLabel('Surel penerima').fill('nara@contoh.id'); await admin.getByLabel('Nama lengkap').fill('Nara Wibisana'); await admin.getByLabel('Bidang keahlian').fill('Navigasi pantai'); await admin.getByLabel('Skor ujian').fill('91'); await admin.click('text=Lanjut tinjau'); await admin.click('text=Tanda tangani dan kirim'); await lihat(admin, '.bigcode')
  const vc = (await admin.innerText('.bigcode')).trim(); await admin.waitForFunction(() => !document.querySelector('.toast'), undefined, { timeout: 15_000 }); await foto(admin, '04-terbit'); ok('kredensial terbit ' + vc, vc.startsWith('VC-'))

  bab('4. Dompet dan berbagi sebagian')
  await tautan('nara@contoh.id', /mengirim kredensial/); await daftar(nara, 'Nara Wibisana', 'nara@contoh.id', '.pass'); await foto(nara, '05-dompet'); ok('kredensial menunggu lalu masuk ke dompet akun baru')
  await nara.click('.pass'); await nara.click('text=Bagikan bukti'); await nara.getByLabel('Penerima').fill('Pelabuhan Uji'); await nara.click('text=Setujui dan bagikan'); await lihat(nara, 'dialog .bigcode'); const pr = (await nara.innerText('dialog .bigcode')).trim(); await foto(nara, '06-bagikan')
  const tamu = await buka(); await ke(tamu, '/verifikasi?kode=' + pr); await lihat(tamu, '.result.res-valid'); const isi = await tamu.innerText('main'); await foto(tamu, '07-verifikasi'); ok('tamu melihat bidang, tetapi tidak melihat nama dan skor', isi.includes('Navigasi pantai') && !isi.includes('Nara') && !isi.includes('91'))

  await ke(tamu, '/verifikasi'); await tamu.getByLabel('Peminta').fill('Galangan Uji'); await tamu.click('text=Buat permintaan'); await lihat(tamu, '.bigcode'); const rq = (await tamu.innerText('.bigcode')).trim(); ok('QR permintaan bukti membuka halaman jawaban yang benar', (await pindai(tamu, '.qr')) === `${WEB}/#/jawab?kode=${rq}`); await foto(tamu, '16-minta-bukti')
  await nara.keyboard.press('Escape'); const asalNara = nara.url().split('#')[1]; await ke(nara, '/jawab?kode=' + rq); await lihat(nara, 'text=Galangan Uji'); await lihat(nara, 'text=belum diikat ke perangkat ini'); await foto(nara, '17-jawab'); await nara.click('text=Tanda tangani dan jawab'); await lihat(nara, 'h2:has-text("Jawaban terkirim")')
  await lihat(tamu, '.result.res-valid'); const langsung = await tamu.innerText('main'); await foto(tamu, '18-bukti-langsung'); ok('bukti langsung: ditandatangani perangkat pemegang, klaim lain tetap tertutup', langsung.includes('Dijawab langsung dari perangkat pemegang') && langsung.includes('Navigasi pantai') && !langsung.includes('Nara') && !langsung.includes('91'))
  await ke(nara, '/dompet'); await lihat(nara, 'h1:has-text("Dompet")'); await ke(nara, '/jawab?kode=' + rq); await lihat(nara, 'text=sudah dijawab, atau sudah berakhir'); ok('permintaan hanya berlaku sekali')
  await ke(nara, '/kredensial/' + vc); await lihat(nara, 'text=Terikat ke perangkat ini'); await nara.click('text=Buat kode'); await lihat(nara, 'dialog[open] .bigcode'); ok('tawaran ke dompet lain: kode dan PIN sekali pakai', /^\d{6}$/.test((await nara.innerText('dialog[open] .bigcode')).trim())); await foto(nara, '25-dompet-lain'); ok('QR dompet lain terbaca di layar HP', (await pindai(nara, 'dialog[open] .qr')).startsWith('openid-credential-offer://?credential_offer=')); await nara.keyboard.press('Escape'); ok('kunci pemegang tidak bisa diambil dari peramban', await nara.evaluate(() => new Promise((ya) => { const r = indexedDB.open('vc-perangkat'); r.onsuccess = () => { const g = r.result.transaction('kunci').objectStore('kunci').getAll(); g.onsuccess = async () => { const k = g.result[0].privateKey as CryptoKey; ya(!k.extractable && (await crypto.subtle.exportKey('jwk', k).then(() => false, () => true))) } } })))
  const lain = await buka({ storageState: await nara.context().storageState() }); await ke(lain, '/kredensial/' + vc); await lihat(lain, 'text=Terikat ke perangkat lain'); ok('perangkat lain dengan akun yang sama tidak ikut memegang kunci'); await lain.context().close()
  await ke(nara, asalNara)

  bab('5. Bukti di blockchain lokal')
  // Kembali sebelum transisi halaman pertama selesai: layar harus mengikuti alamat terakhir
  await nara.keyboard.press('Escape')
  await nara.evaluate(async () => { const asal = location.hash; location.hash = '#/dompet'; await new Promise((r) => addEventListener('hashchange', r, { once: true })); location.hash = asal })
  await nara.waitForTimeout(1200); ok('pindah halaman dengan cepat: layar sesuai alamat', await nara.locator('.timeline').isVisible())
  await ke(nara, '/kredensial/' + vc); await lihat(nara, 'text=Sidik tercatat di blockchain', 110_000); await nara.locator('.timeline').scrollIntoViewIfNeeded(); await foto(nara, '08-riwayat-blockchain'); ok('riwayat pemegang menampilkan catatan blockchain')
  await ke(tamu, '/verifikasi?kode=' + vc); await lihat(tamu, '.checks li.yes >> text=Sidiknya tercatat di blockchain')
  const [unduh] = await Promise.all([tamu.waitForEvent('download'), tamu.click('text=Unduh bukti blockchain')]), bukti = JSON.parse(readFileSync(await unduh.path(), 'utf8')); ok('bukti blockchain terunduh tanpa data pribadi', bukti.contract && bukti.proof && !JSON.stringify(bukti).includes('Nara'))

  bab('6. Pencabutan, tiga bahasa, dan keadaan gagal')
  await ke(admin, '/penerbit'); await admin.click('button[aria-label^="Cabut"]'); await admin.getByLabel('Alasan').fill('Data keliru'); await admin.click('dialog[open] button[type=submit]'); await lihat(admin, 'tbody .st-revoked'); await foto(admin, '09-dicabut'); ok('penerbit mencabut kredensial')
  await tamu.click('button[type=submit]'); await lihat(tamu, '.result.res-revoked'); ok('pencabutan langsung terlihat oleh publik')
  await tamu.getByLabel('Kode kredensial atau bukti').fill('pr-aaaa-bbbb-cccc'); await tamu.click('button[type=submit]'); await lihat(tamu, '.result.res-unknown'); ok('kode asal ditandai tidak dikenal')
  await ke(nara, '/penerbit'); await lihat(nara, 'text=Ruang ini tidak punya'); ok('pemegang tidak bisa membuka ruang penerbit')
  const pergi = await buka(); await daftar(pergi, 'Akan Pergi', 'pergi@contoh.id', 'text=Dompetmu masih kosong'); await ke(pergi, '/akun'); await pergi.getByLabel('Kata sandi sekarang').fill(SANDI); await pergi.getByLabel('Kata sandi baru').fill('Layar-Baru-7310'); await pergi.click('form button[type=submit]'); await lihat(pergi, 'text=Kata sandi diganti'); await foto(pergi, '19-akun')
  await pergi.click('.btn-danger'); await pergi.click('text=Ya, hapus akun'); await lihat(pergi, '.hero'); await ke(pergi, '/dompet'); await lihat(pergi, 'text=Masuk untuk melanjutkan'); ok('ganti kata sandi, lalu hapus akun'); await pergi.context().close()
  const dua = await buka(); await ke(dua, '/masuk?daftar=1'); await lihat(dua, '#setuju'); await dua.getByLabel('Nama lengkap').fill('Dua Langkah'); await dua.getByLabel('Surel').fill('dua@contoh.id'); await dua.getByLabel('Kata sandi').fill(SANDI); await dua.click('button[type=submit]'); await lihat(dua, '#setuju-h'); ok('tanpa menyetujui ketentuan, pendaftaran ditolak dengan alasannya')
  await daftar(dua, 'Dua Langkah', 'dua@contoh.id', 'text=Dompetmu masih kosong'); await ke(dua, '/akun'); await dua.click('button:has-text("Aktifkan")'); await lihat(dua, 'dialog[open] .qr'); await foto(dua, '23-dua-langkah'); const rahasia = await dua.innerText('dialog[open] code.wrap'); ok('QR autentikator terbaca dan sama dengan kunci tertulis', (await pindai(dua, 'dialog[open] .qr')).includes('secret=' + rahasia.replace(/\s/g, '')))
  await dua.getByLabel('Kode verifikasi').fill(totp(rahasia, -1)); await dua.click('dialog[open] button[type=submit]'); await lihat(dua, '.recovery li'); const pulih = await dua.locator('.recovery li').allInnerTexts(); await foto(dua, '24-kode-pemulihan'); await dua.click('text=Sudah kusimpan'); await lihat(dua, 'text=Kode pemulihan tersisa: 10')
  await ke(dua, '/akun'); await dua.click('button:has-text("Keluar")'); await lihat(dua, '.hero'); const masuk = async (kode: string) => { await ke(dua, '/masuk'); await dua.getByLabel('Surel').fill('dua@contoh.id'); await dua.getByLabel('Kata sandi').fill(SANDI); await dua.click('button[type=submit]'); await dua.getByLabel('Kode verifikasi').fill(kode); await dua.click('button[type=submit]') }
  await masuk('000000'); await lihat(dua, 'text=Kode tidak cocok'); await dua.getByLabel('Kode verifikasi').fill(totp(rahasia)); await dua.click('button[type=submit]'); await lihat(dua, 'h1:has-text("Dompet")'); ok('dua langkah: aktif, kode salah ditolak, kode benar masuk', pulih.length === 10)
  await ke(dua, '/akun'); const [berkas] = await Promise.all([dua.waitForEvent('download'), dua.click('text=Unduh dataku')]), milik = JSON.parse(readFileSync(await berkas.path(), 'utf8')); ok('unduh data pribadi: lengkap, tanpa rahasia', milik.account.email === 'dua@contoh.id' && milik.account.terms_version && !/scrypt|totp_enc|token/.test(JSON.stringify(milik)))
  await dua.click('button:has-text("Keluar")'); await lihat(dua, '.hero'); await masuk(pulih[0]); await lihat(dua, 'h1:has-text("Dompet")'); ok('kode pemulihan menggantikan HP yang hilang'); await dua.context().close()
  // Transkrip: tempel dari lembar kerja, IPK yang salah ditolak, lalu dibuka utuh oleh pemegangnya
  await ke(admin, '/templat'); await admin.click('button:has-text("Templat baru")'); await lihat(admin, 'dialog[open] .choices'); ok('empat templat resmi dan satu kosong tersedia', (await admin.locator('dialog[open] .choices button').count()) === 5); await foto(admin, '26-pilih-templat'); await admin.click('dialog[open] button:has-text("Transkrip perguruan tinggi")'); await admin.click('text=Simpan templat'); await lihat(admin, '.toast')
  await ke(admin, '/terbitkan'); await admin.click('.choices button:has-text("Salinan digital transkrip")'); await admin.click('text=Lanjut isi klaim')
  for (const [k, v] of Object.entries({ 'Surel penerima': 'siswa@contoh.id', 'Nomor transkrip nilai': 'TR-CONTOH-001', 'Nama lengkap': 'Siswa Contoh', 'Tempat lahir': 'Kota Contoh', 'Tanggal lahir': '2004-02-29', 'Nomor induk mahasiswa': '00000001', 'Program pendidikan': 'Sarjana', 'Program studi': 'Teknik Contoh', 'Nomor pokok program studi': '00000', 'Nomor pokok perguruan tinggi': '000000', 'Indeks prestasi kumulatif': '3,90', 'Tempat penerbitan dokumen asli': 'Kota Contoh', 'Tanggal penerbitan dokumen asli': '2026-09-27', 'Penanda tangan dokumen asli': 'Pejabat Contoh', 'Jabatan penanda tangan': 'Dekan' })) await admin.getByLabel(k, { exact: true }).fill(v)
  await admin.evaluate((t) => { const d = new DataTransfer(); d.setData('text', t); document.querySelector('.grade-row input')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, 'No\tKode\tMata Kuliah\tSKS\tNilai\n1\tIF101\tAlgoritma Contoh\t4\tA\n2\tIF102\tBasis Data Contoh\t3\tB+\n3\tIF103\tKalkulus Contoh\t3\tC')
  ok('tempelan dari lembar kerja menjadi tiga baris dengan bobot terisi', (await admin.locator('.grade-row').count()) === 3 && await admin.getByLabel('Bobot, baris 2').inputValue() === '3,3'); await admin.click('text=Lanjut tinjau'); await lihat(admin, 'text=Angka ini tidak cocok dengan daftar nilainya.'); await foto(admin, '27-isi-transkrip')
  await admin.getByLabel('Indeks prestasi kumulatif', { exact: true }).fill('3,19'); await admin.click('text=Lanjut tinjau'); await admin.click('text=Tanda tangani dan kirim'); await lihat(admin, '.bigcode'); ok('IPK yang salah ditolak, yang cocok terbit')
  const siswa = await buka({ viewport: { width: 390, height: 844 }, hasTouch: true }); await daftar(siswa, 'Siswa Contoh', 'siswa@contoh.id', '.pass'); await siswa.click('.pass'); await lihat(siswa, '.grades'); await lihat(siswa, 'text=salinan digital yang mendampingi transkrip'); await siswa.click('text=Bagikan bukti'); await siswa.getByLabel('Penerima').fill('Pelabuhan Uji'); await siswa.click('text=Setujui dan bagikan'); await lihat(siswa, 'dialog .bigcode'); const tr = (await siswa.innerText('dialog .bigcode')).trim(); await siswa.keyboard.press('Escape')
  await ke(tamu, '/verifikasi?kode=' + tr); await lihat(tamu, '.result.res-valid'); const tertutup = await tamu.innerText('main'); ok('transkrip: IPK terlihat, daftar nilai tertutup utuh, keterangan pendamping tampil', tertutup.includes('3,19') && !/Kalkulus|Algoritma/.test(tertutup) && tertutup.includes('mendampingi transkrip') && !tertutup.includes('Siswa Contoh')); await foto(tamu, '28-periksa-transkrip')
  await siswa.click('text=Bagikan bukti'); await siswa.getByLabel('Penerima').fill('Kampus Uji'); await siswa.click('dialog[open] [aria-label="Buka Daftar mata kuliah"]'); await siswa.click('text=Setujui dan bagikan'); await lihat(siswa, 'dialog .bigcode'); const tr2 = (await siswa.innerText('dialog .bigcode')).trim(); await ke(tamu, '/verifikasi?kode=' + tr2); await lihat(tamu, '.result.res-valid .checks'); await lihat(tamu, '.grades tbody tr'); ok('daftar nilai dibuka utuh: ketiga mata kuliah terlihat', (await tamu.locator('.grades tbody tr').count()) === 3); await foto(tamu, '29-transkrip-terbuka')
  const cacat = new Set<string>()
  for (const tema of ['terang', 'gelap']) for (const [p, r] of [[tamu, '/'], [tamu, '/masuk'], [tamu, '/verifikasi'], [tamu, '/verifikasi?kode=' + vc], [tamu, '/verifikasi?kode=' + tr2], [tamu, '/kontak'], [tamu, '/dukung'], [tamu, '/privasi'], [tamu, '/ketentuan'], [tamu, '/masuk?daftar=1'], [nara, '/dompet'], [nara, '/jawab'], [nara, '/akun'], [nara, '/kredensial/' + vc], [admin, '/penerbit'], [admin, '/terbitkan'], [admin, '/templat'], [admin, '/organisasi'], [admin, '/audit'], [pengelola, '/admin']] as const) {
    await ke(p, r); await p.evaluate((x) => { document.documentElement.dataset.theme = x }, tema); await p.waitForTimeout(r.includes('kode') ? 2200 : 1100); await p.evaluate(() => document.getAnimations().forEach((x) => { if (x.effect?.getComputedTiming().endTime !== Infinity) x.finish() })); /* yang diukur keadaan akhir, bukan tengah animasi */ await p.evaluate(axe.source)
    for (const v of await p.evaluate(async () => (await (globalThis as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((v: any) => [v.id, v.impact, v.nodes.map((n: any) => n.target.join(' ')).slice(0, 3)]))) cacat.add(`${tema} ${r.split('?')[0]} ${v[0]} (${v[1]}): ${v[2]}`)
  }
  ok('aksesibilitas WCAG 2.1 AA di 20 layar, tema terang dan gelap' + [...cacat].map((x) => '\n      ' + x).join(''), !cacat.size); await ke(tamu, '/verifikasi?kode=' + vc)
  const meluber: string[] = []
  for (const w of [320, 390, 768, 1366]) for (const r of ['/', '/masuk', '/penerbit', '/terbitkan', '/templat', '/organisasi', '/akun', '/audit', '/verifikasi', '/kontak', '/dukung', '/privasi', '/ketentuan', '/jawab', '/dompet']) { await admin.setViewportSize({ width: w, height: 800 }); await ke(admin, r); await admin.waitForTimeout(160); if (await admin.evaluate(() => document.documentElement.scrollWidth - innerWidth > 1)) meluber.push(w + r) }
  ok('tampilan pas di layar 320 sampai 1366 piksel ' + meluber, !meluber.length); ok('tidak ada galat JavaScript ' + [...galat], !galat.size)
  const salah: string[] = []
  for (const [zona, peramban, harus] of [['Asia/Jakarta', 'en-US', 'id'], ['Asia/Jayapura', 'zh-CN', 'id'], ['Asia/Shanghai', 'en-US', 'zh-CN'], ['Asia/Urumqi', 'id-ID', 'zh-CN'], ['Europe/London', 'id-ID', 'id'], ['America/New_York', 'zh-CN', 'zh-CN'], ['Europe/London', 'fr-FR', 'en'], ['Asia/Tokyo', 'ja-JP', 'en']] as const) {
    const p = await buka({ timezoneId: zona, locale: peramban }); await ke(p, '/'); await lihat(p, '.hero'); const dapat = await p.evaluate(() => document.documentElement.lang); if (dapat !== harus) salah.push(`${zona}: ${dapat}`)
    if (zona === 'Asia/Tokyo') { await bahasa(p, 'id'); await p.reload(); if (await p.evaluate(() => document.documentElement.lang) !== 'id') salah.push('pilihan sendiri tidak diingat') }
    await p.context().close()
  }
  ok('bahasa mengikuti lokasi, lalu bahasa peramban, dan pilihan sendiri diutamakan ' + salah, !salah.length)

  bab('7. Navigasi dan ganti bahasa di tempat')
  const nav = await buka(), H1 = async (p: Page) => (await p.locator('h1').first().textContent())!
  await ke(nav, '/'); await lihat(nav, '.hero'); const tuju: string[] = []
  for (const [teks, rute, judul] of [['Periksa kredensial', '/verifikasi', 'Periksa kredensial'], ['Kontak', '/kontak', 'Kontak'], ['Dukung', '/dukung', 'Dukung VerityChain'], ['Beranda', '/', 'Buktikan yang perlu saja.']]) {
    await nav.click(`.sitenav a:has-text("${teks}")`); await nav.waitForFunction((j) => document.querySelector('h1')?.textContent?.startsWith(j), judul)
    if (!nav.url().endsWith('#' + rute) || await nav.locator('.sitenav [aria-current=page]').innerText() !== teks) tuju.push(rute)
  }
  ok('bilah navigasi: setiap tautan sampai, dan halaman aktif ditandai ' + tuju, !tuju.length)
  const kaki = await nav.$$eval('.sitefoot nav a', (a) => a.map((x) => x.getAttribute('href'))); ok('kaki halaman: hanya rute yang ada', JSON.stringify(kaki) === JSON.stringify(['#/', '#/verifikasi', '#/masuk', '#/kontak', '#/dukung', '#/privasi', '#/ketentuan']))
  ok('catatan ilustrasi ada di dekat contohnya, bukan di navigasi', await nav.locator('.journey .sample').count() === 1 && !(await nav.locator('.sitebar, .sitefoot').allInnerTexts()).join().includes('ilustrasi'))

  await ke(nav, '/verifikasi'); await lihat(nav, '.verify-form'); await nav.evaluate(() => { (globalThis as any).tanda = 1 })
  await nav.click('.verify-form button[type=submit]'); await lihat(nav, 'text=Masukkan kode dari pemegang kredensial.'); await nav.getByLabel('Peminta').fill('Galangan Uji')
  await bahasa(nav, 'en'); const enErr = await nav.innerText('.verify-form .err')
  ok('ganti bahasa tanpa memuat ulang: judul, pesan kesalahan, dan isian', await nav.evaluate(() => (globalThis as any).tanda === 1) && await H1(nav) === 'Verify a credential' && /Enter the code/.test(enErr) && await nav.getByLabel('Requester').inputValue().catch(() => '') === 'Galangan Uji' && nav.url().endsWith('#/verifikasi'))
  await nav.fill('.verify-form input', vc); await nav.click('.verify-form button[type=submit]'); await lihat(nav, '.result.res-revoked'); await bahasa(nav, 'zh')
  ok('hasil pemeriksaan tetap ada dan ikut berganti bahasa', /已被颁发方吊销/.test(await nav.innerText('.result')) && await nav.inputValue('.verify-form input') === vc && await nav.evaluate(() => (globalThis as any).tanda === 1)); await foto(nav, '21-ganti-bahasa')
  await nav.reload(); await lihat(nav, '.sitebar'); const jejak: string[] = []
  for (const [rute, judul] of [['/verifikasi', '验证凭证'], ['/kontak', '联系'], ['/dukung', '支持 VerityChain'], ['/privasi', '隐私政策'], ['/ketentuan', '服务条款']]) { await ke(nav, rute); await nav.waitForTimeout(300); if (await H1(nav) !== judul) jejak.push(rute + await H1(nav)) }
  ok('pilihan bahasa bertahan setelah pindah halaman dan dimuat ulang ' + jejak, !jejak.length)
  await nav.focus('.langmenu .popbtn'); await nav.keyboard.press('Enter'); await nav.keyboard.press('ArrowUp'); await nav.keyboard.press('Enter'); await nav.waitForFunction(() => document.documentElement.lang === 'en'); const kembali = await nav.evaluate(() => document.activeElement?.className)
  await nav.keyboard.press('Enter'); await nav.keyboard.press('Escape'); ok('menu bahasa bisa dipakai dengan papan ketik, dan fokus kembali ke tombolnya', kembali === 'popbtn' && !(await nav.locator('.popover').count()) && await nav.evaluate(() => document.activeElement?.className) === 'popbtn'); await nav.context().close()
  for (const w of [390, 360]) {
    const hp = await buka({ viewport: { width: w, height: 760 }, hasTouch: true }); await ke(hp, '/kontak'); await lihat(hp, '.contacts'); await hp.click('.burger'); await lihat(hp, '.mmenu-in'); await hp.waitForTimeout(400); if (w === 390) await foto(hp, '22-menu-hp')
    await hp.evaluate(axe.source); const c = await hp.evaluate(async () => (await (globalThis as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((v: any) => v.id + v.nodes[0].target))
    await hp.click('.mmenu [data-lang=en]'); await hp.waitForFunction(() => document.documentElement.lang === 'en'); const isi = await hp.innerText('.mmenu'); await hp.click('.mmenu a:has-text("Support")'); await hp.waitForFunction(() => document.querySelector('h1')?.textContent === 'Support VerityChain')
    ok(`menu HP ${w} piksel: bahasa, tautan, tertutup sendiri, dan aksesibel ${c}`, /Appearance/.test(isi) && !(await hp.locator('.mmenu[open]').count()) && !c.length); await hp.context().close()
  }
  const sisip: string[] = [], pindah = await buka({ storageState: await admin.context().storageState() }), kamusEn = (await import('../web/src/bahasa/en.ts')).default as Record<string, string>
  for (const r of ['/', '/masuk?daftar=1', '/penerbit', '/terbitkan', '/templat', '/organisasi', '/akun', '/audit', '/verifikasi', '/kontak', '/dukung', '/privasi', '/ketentuan', '/jawab']) {
    await ke(pindah, r); await pindah.waitForTimeout(500); await bahasa(pindah, 'en'); await pindah.waitForTimeout(200); const t = await pindah.evaluate(() => document.body.innerText + [...document.querySelectorAll('[aria-label], [placeholder], [title]')].flatMap((e) => ['aria-label', 'placeholder', 'title'].map((a) => e.getAttribute(a) ?? '')).join('\n'))
    for (const k of Object.keys(kamusEn)) if (k.length > 7 && !/[{|]/.test(k) && kamusEn[k] !== k && !['Nama lengkap', 'Bidang keahlian', 'Skor ujian', 'Pelabuhan Uji'].includes(k) && t.includes(k)) sisip.push(`${r}: ${k}`); await bahasa(pindah, 'id')
  }
  ok('ganti bahasa di tempat: tidak ada kalimat Indonesia tertinggal di 14 halaman ' + sisip.slice(0, 6), !sisip.length); await pindah.context().close()

  bab('8. Tampilan dalam bahasa lain')
  const sesi = await admin.context().storageState(), DATA_UJI = new Set(['Nama lengkap', 'Bidang keahlian', 'Skor ujian', 'Pelabuhan Uji'])
  for (const [kode, nama, judul] of [['en', 'Inggris', 'Overview'], ['zh', 'Mandarin', '概览']] as const) {
    const kamus = (await import(`../web/src/bahasa/${kode}.ts`)).default as Record<string, string>, kalimat = Object.keys(kamus).filter((k) => k.length > 7 && !/[{|]/.test(k) && kamus[k] !== k && !DATA_UJI.has(k))
    const p = await buka({ storageState: sesi }), sisa = new Set<string>(), lebar: string[] = []; await p.addInitScript((l) => localStorage.setItem('vc.lang', l), kode)
    await ke(p, '/penerbit'); await lihat(p, `h1:has-text("${judul}")`); await foto(p, '10-ringkasan-' + kode)
    for (const r of ['/', '/masuk', '/masuk?daftar=1', '/konfirmasi-surel', '/organisasi-baru', '/penerbit', '/terbitkan', '/templat', '/organisasi', '/akun', '/audit', '/verifikasi', '/kontak', '/dukung', '/privasi', '/ketentuan', '/jawab', '/verifikasi?kode=' + vc, '/kredensial/' + vc, '/tidak-ada']) {
      await p.setViewportSize({ width: 1280, height: 800 }); await ke(p, r); await p.waitForTimeout(r.includes('kode') ? 1400 : 350); const isi = await p.evaluate(() => document.body.innerText); for (const k of kalimat) if (isi.includes(k)) sisa.add(`${r}: ${k}`); const rusak = isi.match(/.{0,20}(false|undefined|NaN|\{\d\}).{0,10}/); if (rusak) sisa.add(`${r}: teks rusak "${rusak[0]}"`)
      for (const w of [320, 390, 768, 1366]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth > 1)) lebar.push(w + r) }
    }
    await p.setViewportSize({ width: 1280, height: 800 }); await ke(p, '/'); await p.waitForTimeout(2600); await foto(p, '11-beranda-' + kode); await ke(p, '/verifikasi?kode=' + vc); await lihat(p, '.result.res-revoked'); await foto(p, '20-periksa-' + kode)
    const d = await buka({ storageState: await nara.context().storageState(), viewport: { width: 390, height: 844 } }); await d.addInitScript((l) => localStorage.setItem('vc.lang', l), kode); await ke(d, '/kredensial/' + vc); await lihat(d, '.timeline'); await d.locator('.timeline').scrollIntoViewIfNeeded(); await foto(d, '12-riwayat-' + kode); await d.context().close()
    ok(`bahasa ${nama}: tidak ada kalimat Indonesia tersisa ${[...sisa].slice(0, 6)}`, !sisa.size); ok(`bahasa ${nama}: tampilan pas di semua lebar ${lebar}`, !lebar.length); await p.context().close()
  }
  await mati(); await tamu.click('button[type=submit]'); await lihat(tamu, '.result.res-unavailable'); ok('server mati: hasilnya "belum pasti", bukan "palsu"')
  const audit = cli('audit:verify'); ok('jejak audit, log, dan catatan blockchain utuh', audit.status === 0 && /Catatan blockchain cocok/.test(audit.stdout))
} catch (e) { ok((e as Error).message.split('\n').slice(0, 3).join(' ').replace(/token=\S+/g, 'token=***'), false)
  for (const [i, p] of browser.contexts().flatMap((c) => c.pages()).entries()) await p.screenshot({ path: path.join(HASIL, `gagal-${i + 1}.png`) }).catch(() => {})
} finally {
  await browser.close(); await mati(); node.kill(); await jeda(500); rmSync(DATA, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`\nLolos ${lolos}, gagal ${gagal}. Gambar ada di e2e/hasil/`)
process.exitCode = gagal ? 1 : 0
