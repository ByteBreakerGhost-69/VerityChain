/**
 * Uji seluruh alur lewat browser sungguhan: npm test (tanpa jendela) atau npm run test:tampil (jendela terlihat).
 * Butuh: npm install di server/, contracts/, dan e2e/, serta npm run build di web/ dan contracts/.
 * Server, database, dan rantai Hardhat dibuat sementara lalu dihapus. Data di server/data tidak disentuh.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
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

let lolos = 0, gagal = 0, server: ChildProcess | undefined
const ok = (nama: string, hasil: unknown = true) => { hasil ? lolos++ : gagal++; console.log(hasil ? '  LOLOS' : '  GAGAL', nama) }
const bab = (judul: string) => console.log(`\n${judul}`)
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function tunggu(nama: string, cek: () => Promise<boolean>) { for (const batas = Date.now() + 120_000; Date.now() < batas; await jeda(150)) if (await cek().catch(() => false)) return; throw new Error(nama + ' tidak siap') }

const node = spawn(process.execPath, ['node_modules/hardhat/dist/src/cli.js', 'node', '--port', '18555'], { cwd: CONTRACTS, stdio: 'ignore' })
let env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'development', PORT: String(PORT), APP_ORIGIN: WEB, DATA_DIR: DATA, DATABASE_URL: '', SMTP_URL: '' }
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

const browser = await chromium.launch({ headless: !TAMPIL, slowMo: TAMPIL ? 250 : 0 }), galat = new Set<string>()
const buka = async (o: BrowserContextOptions = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', ...o })).newPage(); p.setDefaultTimeout(20_000)
  p.on('pageerror', (e) => galat.add(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text()) && !(sengajaMati && /ERR_CONNECTION_REFUSED/.test(m.text()))) galat.add(m.text()) })
  return p
}
const ke = (p: Page, rute: string) => p.goto(`${WEB}/#${rute}`)
const foto = async (p: Page, nama: string) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(HASIL, nama + '.png') }) }
const lihat = (p: Page, s: string, timeout?: number) => p.waitForSelector(s, { timeout })
async function daftar(p: Page, nama: string, surel: string, akhir: string) {
  await ke(p, '/masuk?daftar=1'); await p.getByLabel('Nama lengkap').fill(nama); await p.getByLabel('Surel').fill(surel); await p.getByLabel('Kata sandi').fill(SANDI); await p.click('button[type=submit]'); await lihat(p, '.sent')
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
  await mati(); ok('beri akses pengelola', /Berhasil/.test(cli('platform:grant', 'pengelola@contoh.id').stdout)); await nyala()
  await ke(admin, '/organisasi-baru'); await admin.getByLabel('Nama resmi').fill('Lembaga Uji Bahari'); await admin.click('button[type=submit]'); await lihat(admin, 'text=Sedang ditinjau'); ok('ajukan organisasi; sesi bertahan setelah server menyala ulang')
  await pengelola.reload(); await lihat(pengelola, '.who select'); await pengelola.selectOption('.who select', 'platform'); await lihat(pengelola, 'text=Lembaga Uji Bahari'); await pengelola.click('button:has-text("Setujui")'); await pengelola.getByLabel('Alasan').fill('Dokumen lengkap'); await pengelola.click('dialog[open] button[type=submit]'); await lihat(pengelola, 'text=Terverifikasi'); await foto(pengelola, '02-pengelolaan'); ok('pengelola menyetujui organisasi')

  bab('3. Templat dan penerbitan')
  await ke(admin, '/templat'); await admin.reload(); await admin.getByLabel('Nama templat').fill('Sertifikat Keahlian'); await admin.getByLabel('Masa berlaku').fill('24')
  for (const [i, nama] of [[1, 'Bidang keahlian'], [2, 'Skor ujian']] as const) { await admin.click('text=Tambah klaim'); await admin.locator('[aria-label="Nama klaim"]').nth(i).fill(nama) }
  await admin.locator('.fields li').nth(2).locator('.switch').nth(1).click(); await foto(admin, '03-templat'); await admin.click('text=Simpan templat'); await lihat(admin, '.toast'); ok('simpan templat')
  await ke(admin, '/terbitkan'); await admin.click('.choices button'); await admin.click('text=Lanjut isi klaim'); await admin.click('text=Lanjut tinjau'); ok('isian kosong ditolak', (await admin.locator('[aria-invalid=true]').count()) >= 2)
  await admin.getByLabel('Surel penerima').fill('nara@contoh.id'); await admin.getByLabel('Nama lengkap').fill('Nara Wibisana'); await admin.getByLabel('Bidang keahlian').fill('Navigasi pantai'); await admin.getByLabel('Skor ujian').fill('91'); await admin.click('text=Lanjut tinjau'); await admin.click('text=Tanda tangani dan kirim'); await lihat(admin, '.bigcode')
  const vc = (await admin.innerText('.bigcode')).trim(); await foto(admin, '04-terbit'); ok('kredensial terbit ' + vc, /^VC-/.test(vc))

  bab('4. Dompet dan berbagi sebagian')
  await tautan('nara@contoh.id', /mengirim kredensial/); await daftar(nara, 'Nara Wibisana', 'nara@contoh.id', '.pass'); await foto(nara, '05-dompet'); ok('kredensial menunggu lalu masuk ke dompet akun baru')
  await nara.click('.pass'); await nara.click('text=Bagikan bukti'); await nara.getByLabel('Penerima').fill('Pelabuhan Uji'); await nara.click('text=Setujui dan bagikan'); await lihat(nara, 'dialog .bigcode'); const pr = (await nara.innerText('dialog .bigcode')).trim(); await foto(nara, '06-bagikan')
  const tamu = await buka(); await ke(tamu, '/verifikasi?kode=' + pr); await lihat(tamu, '.res-valid'); const isi = await tamu.innerText('main'); await foto(tamu, '07-verifikasi'); ok('tamu melihat bidang, tetapi tidak melihat nama dan skor', isi.includes('Navigasi pantai') && !isi.includes('Nara') && !isi.includes('91'))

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
  await tamu.click('button[type=submit]'); await lihat(tamu, '.res-revoked'); ok('pencabutan langsung terlihat oleh publik')
  await tamu.getByLabel('Kode').fill('pr-aaaa-bbbb-cccc'); await tamu.click('button[type=submit]'); await lihat(tamu, '.res-unknown'); ok('kode asal ditandai tidak dikenal')
  await ke(nara, '/penerbit'); await lihat(nara, 'text=Ruang ini tidak punya'); ok('pemegang tidak bisa membuka ruang penerbit')
  const meluber: string[] = []
  for (const w of [320, 390, 768, 1366]) for (const r of ['/', '/masuk', '/penerbit', '/terbitkan', '/templat', '/organisasi', '/akun', '/audit']) { await admin.setViewportSize({ width: w, height: 800 }); await ke(admin, r); await admin.waitForTimeout(160); if (await admin.evaluate(() => document.documentElement.scrollWidth - innerWidth > 1)) meluber.push(w + r) }
  ok('tampilan pas di layar 320 sampai 1366 piksel ' + meluber, !meluber.length); ok('tidak ada galat JavaScript ' + [...galat], !galat.size)
  const salah: string[] = []
  for (const [zona, peramban, harus] of [['Asia/Jakarta', 'en-US', 'id'], ['Asia/Jayapura', 'zh-CN', 'id'], ['Asia/Shanghai', 'en-US', 'zh-CN'], ['Asia/Urumqi', 'id-ID', 'zh-CN'], ['Europe/London', 'id-ID', 'en'], ['America/New_York', 'zh-CN', 'en'], ['Asia/Tokyo', 'ja-JP', 'en']] as const) {
    const p = await buka({ timezoneId: zona, locale: peramban }); await ke(p, '/'); await lihat(p, '.hero'); const dapat = await p.evaluate(() => document.documentElement.lang); if (dapat !== harus) salah.push(`${zona}: ${dapat}`)
    if (zona === 'Asia/Tokyo') { await p.selectOption('.lang select', 'id'); await p.waitForFunction(() => document.documentElement.lang === 'id'); await p.reload(); if (await p.evaluate(() => document.documentElement.lang) !== 'id') salah.push('pilihan sendiri tidak diingat') }
    await p.context().close()
  }
  ok('bahasa mengikuti lokasi, dan pilihan sendiri diutamakan ' + salah, !salah.length)
  const sesi = await admin.context().storageState(), DATA_UJI = new Set(['Nama lengkap', 'Bidang keahlian', 'Skor ujian', 'Pelabuhan Uji'])
  for (const [kode, nama, judul] of [['en', 'Inggris', 'Overview'], ['zh', 'Mandarin', '概览']] as const) {
    const kamus = (await import(`../web/src/bahasa/${kode}.ts`)).default as Record<string, string>, kalimat = Object.keys(kamus).filter((k) => k.length > 7 && !/[{|]/.test(k) && kamus[k] !== k && !DATA_UJI.has(k))
    const p = await buka({ storageState: sesi }), sisa = new Set<string>(), lebar: string[] = []; await p.addInitScript((l) => localStorage.setItem('vc.lang', l), kode)
    await ke(p, '/penerbit'); await lihat(p, `h1:has-text("${judul}")`); await foto(p, '10-ringkasan-' + kode)
    for (const r of ['/', '/masuk', '/masuk?daftar=1', '/konfirmasi-surel', '/organisasi-baru', '/penerbit', '/terbitkan', '/templat', '/organisasi', '/akun', '/audit', '/verifikasi?kode=' + vc, '/kredensial/' + vc, '/tidak-ada']) {
      await p.setViewportSize({ width: 1280, height: 800 }); await ke(p, r); await p.waitForTimeout(r.includes('kode') ? 1400 : 350); const isi = await p.evaluate(() => document.body.innerText); for (const k of kalimat) if (isi.includes(k)) sisa.add(`${r}: ${k}`); const rusak = isi.match(/.{0,20}(false|undefined|NaN|\{\d\}).{0,10}/); if (rusak) sisa.add(`${r}: teks rusak "${rusak[0]}"`)
      for (const w of [320, 390, 768, 1366]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth > 1)) lebar.push(w + r) }
    }
    await p.setViewportSize({ width: 1280, height: 800 }); await ke(p, '/'); await p.waitForTimeout(2600); await foto(p, '11-beranda-' + kode)
    const d = await buka({ storageState: await nara.context().storageState(), viewport: { width: 390, height: 844 } }); await d.addInitScript((l) => localStorage.setItem('vc.lang', l), kode); await ke(d, '/kredensial/' + vc); await lihat(d, '.timeline'); await d.locator('.timeline').scrollIntoViewIfNeeded(); await foto(d, '12-riwayat-' + kode); await d.context().close()
    ok(`bahasa ${nama}: tidak ada kalimat Indonesia tersisa ${[...sisa].slice(0, 6)}`, !sisa.size); ok(`bahasa ${nama}: tampilan pas di semua lebar ${lebar}`, !lebar.length); await p.context().close()
  }
  await mati(); await tamu.click('button[type=submit]'); await lihat(tamu, '.res-unavailable'); ok('server mati: hasilnya "belum pasti", bukan "palsu"')
  const audit = cli('audit:verify'); ok('jejak audit, log, dan catatan blockchain utuh', audit.status === 0 && /Catatan blockchain cocok/.test(audit.stdout))
} catch (e) { ok((e as Error).message.split('\n').slice(0, 3).join(' ').replace(/token=\S+/g, 'token=***'), false)
  for (const [i, p] of browser.contexts().flatMap((c) => c.pages()).entries()) await p.screenshot({ path: path.join(HASIL, `gagal-${i + 1}.png`) }).catch(() => {})
} finally {
  await browser.close(); await mati(); node.kill(); await jeda(500); rmSync(DATA, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`\nLolos ${lolos}, gagal ${gagal}. Gambar ada di e2e/hasil/`)
process.exitCode = gagal ? 1 : 0
