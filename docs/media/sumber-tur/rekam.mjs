// Tur produk VerityChain: aplikasi sungguhan, server lokal, data contoh. COBA=1 untuk mencoba tanpa merekam.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { PASANG } from './pasang.mjs'
const { chromium } = createRequire(new URL('../../../e2e/uji.ts', import.meta.url))('playwright'), I = JSON.parse(fs.readFileSync(new URL('info.json', import.meta.url))), T = new URL('.', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
const COBA = !!process.env.COBA, K = COBA ? 1 : +(process.env.K ?? 2.5), W = 1600, H = 780, S = 1.2
http.createServer((q, r) => { try { r.end(fs.readFileSync(T + path.basename(new URL(q.url, 'http://x').pathname))) } catch { r.statusCode = 404; r.end() } }).listen(18711, '127.0.0.1').unref()
const out = COBA ? null : fs.createWriteStream(T + 'mentah.mjpg'), log = { bingkai: [], teks: [], bab: [], potong: [] }; let off = 0, V = 0, jalan = false, lalu = performance.now(), aktif = null, akhir = 0
const jam = () => { const n = performance.now(); if (jalan) V += (n - lalu) / 1000 / K; lalu = n; return V }, nyata = (ms) => new Promise((r) => setTimeout(r, ms))
const diam = async (ms) => { if (COBA) return nyata(Math.min(ms, 120)); const s = jam() + ms / 1000; while (jam() < s) await nyata(8) }
const masuk = (b, v) => { v = Math.max(v, akhir); akhir = v; log.bingkai.push([+v.toFixed(4), off, b.length]); off += b.length; out.write(b) }
const browser = await chromium.launch({ channel: 'msedge', args: ['--force-device-scale-factor=1.2', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] })
async function halaman(ck) {
  const c = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: S, locale: 'id-ID', timezoneId: 'Asia/Jakarta' }); if (ck) { const [name, value] = ck.split(/=(.*)/s); await c.addCookies([{ name, value, url: I.WEB }]) }
  const p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => { console.log('GALAT', e.message); process.exitCode = 1 }); await p.addInitScript(PASANG, K); p.s = await c.newCDPSession(p)
  const pelan = () => p.s.send('Animation.setPlaybackRate', { playbackRate: 1 / K }).catch(() => {}); await p.s.send('Animation.enable'); await pelan(); p.on('domcontentloaded', pelan)
  p.s.on('Page.screencastFrame', (f) => { p.s.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (p === aktif && jalan) { const telat = (performance.timeOrigin + performance.now()) / 1000 - f.metadata.timestamp; masuk(Buffer.from(f.data, 'base64'), jam() - Math.max(0, Math.min(1, telat)) / K) } }); return p
}
const henti = async () => { jam(); jalan = false; if (aktif && !COBA) await aktif.s.send('Page.stopScreencast').catch(() => {}) }
/** Tampilkan halaman ini di rekaman. Persiapannya terjadi di luar rekaman. */
async function layar(p, siap) { await henti(); if (siap) await siap(p); aktif = p; await p.bringToFront(); log.potong.push(V); if (!COBA) { await nyata(200); masuk(Buffer.from((await p.s.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64'), V); await p.s.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * S, maxHeight: H * S }) } lalu = performance.now(); jalan = true }
const baca = (s) => 1.3 + s.length / 16; let tenggat = 0
/** Teks penjelas. Yang sebelumnya selalu mendapat cukup waktu baca. */
async function kata(s) { if (!COBA) while (jam() < tenggat) await nyata(8); const t = jam(); log.teks.push([+t.toFixed(3), s]); tenggat = t + baca(s); await diam(250) }
const bab = (j) => { log.bab.push([+jam().toFixed(3), j]); console.log(V.toFixed(0) + 's', j) }
const L = (p, l) => (typeof l === 'string' ? p.locator(l).first() : l)
async function tunjuk(p, l) { l = L(p, l); await l.waitFor({ state: 'visible' }); await l.evaluate((e) => window.__dekat(e)); const b = await l.boundingBox(); await p.evaluate(([x, y]) => window.__kursor(x, y), [b.x + Math.min(b.width / 2, 160), b.y + b.height / 2]); return l }
async function klik(p, l) { l = await tunjuk(p, l); const a = p.evaluate(() => window.__tekan()).catch(() => {}); await diam(90); await l.click(); await a; await diam(220) }
async function isi(p, l, s) { l = await tunjuk(p, l); await l.click(); await p.keyboard.press('Control+A'); for (const c of s) { await p.keyboard.type(c); await diam(36) } await diam(160) }
const gulir = (p, d, ms = 1600) => p.evaluate(([a, b]) => window.__gulir(a, b), [d, COBA ? 40 : ms]), ke = (p, r) => p.goto(I.WEB + '/#' + r)
const menuju = (p, sel, atas = 90, ms = 1500) => p.evaluate(([s, a, m]) => window.__gulir(document.querySelector(s).getBoundingClientRect().top - a, m), [sel, atas, COBA ? 40 : ms])
const kartu = (p, a, j, s, w) => p.goto('http://127.0.0.1:18711/kartu.html?' + new URLSearchParams({ a, j, s, w }))
const bahasa = async (p, l) => { await klik(p, '.langmenu .popbtn'); await diam(350); await klik(p, `.langmenu [data-lang=${l}]`); await p.waitForFunction((x) => document.documentElement.lang.startsWith(x), l) }

const k = await halaman(), tamu = await halaman(), admin = await halaman(I.admin), nara = await halaman(I.nara)
// 1
await layar(k, () => kartu(k, 'Tur produk lengkap', 'Kenalan dengan|VerityChain', 'Kredensial digital yang bisa diperiksa siapa pun, tanpa membuka data yang tidak diminta.', '#ff7a59')); bab('Pembuka')
await kata('VerityChain adalah platform untuk menerbitkan, menyimpan, dan memeriksa kredensial digital.')
await kata('Masalahnya: pindaian sertifikat mudah diubah, dan mengirimnya berarti membuka semua isinya.')
await kata('Tur ini memakai aplikasi sungguhan di komputer lokal. Semua orang dan lembaga di dalamnya contoh.'); await kata('Mari kita lihat.'); await diam(900)
// 2
await layar(tamu, async (p) => { await ke(p, '/'); await p.waitForSelector('.hero'); await nyata(900) }); bab('Beranda dan navigasi')
await kata('Ini beranda. Di bilah atas ada Beranda, Periksa kredensial, Kontak, dan Dukung.')
await tunjuk(tamu, '.sitenav a >> nth=1'); await diam(300); await tunjuk(tamu, '.sitenav a >> nth=3'); await diam(500)
await kata('Kalau sudah memegang kode, kamu bisa langsung memeriksanya dari sini.'); await tunjuk(tamu, '.quick input'); await diam(900)
await kata('Di bawahnya ada penjelasan singkat, lalu perjalanan satu kredensial dari terbit sampai diperiksa.'); await menuju(tamu, '.about', 110); await diam(1600); await menuju(tamu, '.journey', 90, 2600); await diam(900); await gulir(tamu, 720, 2200); await diam(500); await gulir(tamu, 720, 2200); await diam(400)
await kata('Pemilik kredensial memilih bagian mana yang terlihat. Yang tertutup tidak pernah dikirim.'); await menuju(tamu, '#privasi', 60, 2000); await klik(tamu, '#privasi .toggles li:nth-child(4) .switch'); await diam(700); await klik(tamu, '#privasi .toggles li:nth-child(4) .switch'); await diam(500)
await kata('Ubah satu huruf saja, dan sidik digitalnya berubah total. Begitu cara perubahan ketahuan.'); await menuju(tamu, '#bukti', 60, 2200); await tunjuk(tamu, '#isi-surat'); await tamu.click('#isi-surat'); await tamu.keyboard.press('End'); await tamu.keyboard.press('Backspace'); await diam(120); await tamu.keyboard.type('7'); await diam(1700)
// 3
await layar(tamu, async (p) => { await ke(p, '/verifikasi'); await p.waitForSelector('.verify-form'); await p.evaluate(() => scrollTo(0, 0)); await nyata(900) }); bab('Ganti bahasa')
await kata('Tampilannya tersedia dalam tiga bahasa. Bahasa awalnya mengikuti lokasi dan perambanmu.'); await bahasa(tamu, 'en'); await diam(1100)
await kata('Semua teks langsung berganti di tempat. Halaman tidak dimuat ulang, dan isian tidak hilang.'); await bahasa(tamu, 'zh'); await diam(1500); await gulir(tamu, 420, 1300); await diam(700); await gulir(tamu, -420, 1000); await bahasa(tamu, 'id'); await diam(400)
// 4
bab('Memeriksa kredensial')
await kata('Untuk memeriksa, masukkan kode dari pemegang kredensial. Kamu tidak perlu akun.'); await isi(tamu, '.verify-form input', I.pr); await klik(tamu, '.verify-form button[type=submit]'); await tamu.waitForSelector('.result.res-valid'); await diam(700)
await kata('Kode PR menampilkan hasilnya, apa saja yang dicocokkan, dan klaim yang dibuka pemegang.'); await menuju(tamu, '.result', 90, 1400); await diam(1200); await menuju(tamu, '.disclosed', 90, 1600); await diam(1200)
await kata('Nama, skor, dan nomor peserta tetap tertutup. Nilainya memang tidak pernah dikirim.'); await tunjuk(tamu, '.disclosed .cert dd >> nth=0'); await diam(1500)
await kata('Sekarang kode yang kredensialnya sudah dicabut. Hasilnya langsung bilang jangan dipakai.'); await gulir(tamu, -3000, 1200); await isi(tamu, '.verify-form input', I.cabut); await klik(tamu, '.verify-form button[type=submit]'); await tamu.waitForSelector('.result.res-revoked'); await diam(1500)
await kata('Kode yang salah tidak pernah disebut sah. Delapan arti hasil dijelaskan di halaman yang sama.'); await isi(tamu, '.verify-form input', 'VC-AAAA-BBBB'); await klik(tamu, '.verify-form button[type=submit]'); await tamu.waitForSelector('.result.res-unknown'); await diam(900); await menuju(tamu, '#arti', 90, 1500); await klik(tamu, '#arti .pick button:nth-child(3)'); await diam(700); await klik(tamu, '#arti .pick button:nth-child(8)'); await diam(1000)
// 5
await layar(admin, async (p) => { await ke(p, '/penerbit'); await p.waitForSelector('.cabinet'); await nyata(1200) }); bab('Penerbit menerbitkan')
await kata('Ini ruang penerbit, dengan akun contoh. Di beta publik, pendaftaran akun masih ditutup.'); await diam(900); await gulir(admin, 360, 1300); await diam(700); await gulir(admin, -360, 900)
await kata('Untuk menerbitkan, pilih templat yang sudah disusun lembaga.'); await klik(admin, '.side a:has-text("Terbitkan")'); await klik(admin, '.choices button'); await klik(admin, 'button:has-text("Lanjut isi klaim")')
await kata('Isi data penerima. Klaim yang sensitif akan tertutup sejak awal di dompet pemegang.')
await isi(admin, admin.getByLabel('Surel penerima'), 'nara@contoh.id'); for (const [a, b] of [['Nama lengkap', 'Nara Wibisana'], ['Bidang keahlian', 'Penyelaman teknis'], ['Tingkat', 'Madya'], ['Skor ujian', '90'], ['Nomor peserta', '2204-233']]) await isi(admin, admin.getByLabel(a, { exact: true }), b)
await klik(admin, 'form button[type=submit], button:has-text("Tinjau")')
await kata('Tinjau sekali lagi, lalu tanda tangani. Setelah terbit, isinya terkunci.'); await diam(900); await klik(admin, 'button:has-text("Tanda tangani")'); await admin.waitForSelector('.bigcode'); const baru = (await admin.innerText('.bigcode')).trim(); await diam(2400)
// 6
await layar(nara, async (p) => { await ke(p, '/dompet'); await p.waitForSelector('.pass'); await p.reload(); await p.waitForSelector(`a[href*="${baru}"]`); await nyata(1200) }); bab('Dompet pemegang')
await kata('Kredensial itu langsung masuk ke dompet pemegang. Hanya ia yang bisa membagikannya.'); await diam(900); await klik(nara, `a[href*="${baru}"]`); await nara.waitForSelector('.timeline'); await diam(1000)
await kata('Saat membagikan, pemegang menulis siapa penerimanya dan memilih klaim yang dibuka.'); await klik(nara, 'button:has-text("Bagikan bukti")'); await nara.waitForSelector('dialog[open]'); await diam(400); await isi(nara, nara.getByLabel('Penerima'), 'Galangan Kapal Mentari'); await klik(nara, 'dialog[open] .toggles li:nth-child(1) .switch'); await diam(600); await klik(nara, 'dialog[open] .toggles li:nth-child(1) .switch'); await diam(400)
await klik(nara, 'button:has-text("Setujui dan bagikan")'); await nara.waitForSelector('dialog[open] .bigcode'); await kata('Hasilnya kode dan QR yang bisa ditarik kapan saja. Siapa pun yang memegangnya melihat hal yang sama.'); await diam(1600)
// 7
await layar(tamu, async (p) => { await ke(p, '/kontak'); await p.waitForSelector('.contacts'); await p.evaluate(() => scrollTo(0, 0)); await nyata(800) }); bab('Kontak dan dukungan')
await kata('Halaman Kontak memuat semua kanal resmi. ID WeChat dan surel bisa disalin.'); await diam(700); await klik(tamu, 'button:has-text("Salin ID")'); await diam(700); await gulir(tamu, 420, 1400); await diam(700)
await klik(tamu, '.sitenav a >> nth=3'); await tamu.waitForFunction(() => document.querySelector('h1')?.textContent.startsWith('Dukung')); await kata('Dukungan dana belum dibuka. Kalau ada yang memintanya atas nama VerityChain, jangan dikirim.'); await diam(900); await gulir(tamu, 330, 1400); await diam(1000)
// 8
await layar(k, () => kartu(k, 'Yang perlu kamu tahu', 'Masih beta,|dan terus terang', 'Belum ada audit keamanan independen. Blockchain publik belum aktif.', '#ffc94d')); bab('Keamanan')
await kata('Isi kredensial dienkripsi di database, dan setiap sidiknya masuk ke log yang hanya bisa ditambah.')
await kata('Belum ada audit independen, jadi jangan jadikan hasilnya satu-satunya dasar keputusan penting.'); await kata('Pencatatan ke blockchain baru diuji di jaringan lokal.'); await diam(1700)
await layar(k, () => kartu(k, 'Coba sekarang', 'verity-chain|.vercel.app', 'Memeriksa kredensial gratis dan tanpa akun.', '#ff7a59')); bab('Penutup')
await kata('Buka verity-chain.vercel.app. Kode sumbernya ada di GitHub, ByteBreakerGhost-69/VerityChain.'); await kata('Terima kasih sudah menonton.'); while (!COBA && jam() < tenggat + 0.8) await nyata(20)
await henti(); log.akhir = V; if (!COBA) { fs.writeFileSync(T + 'log.json', JSON.stringify(log)); await new Promise((r) => out.end(r)) } await browser.close(); console.log('SELESAI', V.toFixed(1), 's', log.bingkai.length, 'bingkai'); process.exit()
