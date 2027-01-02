# Daftar temuan

Status akhir memakai istilah dari permintaan audit. "Uji" menunjuk berkas di `server/test/` kecuali disebut lain.

## Temuan historis

| No | Temuan | Keadaan awal | Tindakan | Bukti | Status akhir |
|---|---|---|---|---|---|
| 1 | Ikatan kriptografis pemegang | Terbukti: tidak ada | SD-JWT+KB dengan kunci yang dibuat di perangkat, permintaan sekali pakai | `pemegang.test.ts` (6 uji), uji browser | FIXED, BUT EXTERNAL VERIFICATION PENDING |
| 2 | Tanda tangan dan kepercayaan penerbit | Sebagian besar sudah benar. JWKS penerbit yang dibekukan masih dilayani | Hanya penerbit terverifikasi yang dilayani, `kid` dan `vct` ikut dicocokkan | `kredensial.test.ts`, `pemegang.test.ts` | FIXED AND TESTED |
| 3 | Pengungkapan sebagian | Sudah benar | Pemeriksaan bentuk diperketat | Uji memeriksa isi yang benar-benar dikirim | ALREADY FIXED AND VERIFIED |
| 4 | Siklus hidup dan status | Sudah ada: aktif, ditangguhkan, dicabut, kedaluwarsa, daftar status publik | Salinan sebelum diikat ditandai dicabut | `kredensial.test.ts`, `pemegang.test.ts` | ALREADY FIXED AND VERIFIED |
| 5 | Penguatan autentikasi | Sebagian: tidak ada ganti sandi, akun bisa dikunci orang lain, scrypt bisa menghabiskan memori | Ketiganya diperbaiki | `penguatan.test.ts`, `akun.test.ts` | FIXED AND TESTED |
| 6 | Keamanan token sesi | Sudah benar | Sesi lain mati saat sandi diganti | `akun.test.ts`, `penguatan.test.ts` | ALREADY FIXED AND VERIFIED |
| 7 | Izin dan isolasi penyewa | Sudah benar | Tidak perlu diubah | `kredensial.test.ts`: dua organisasi, auditor, tamu | ALREADY FIXED AND VERIFIED |
| 8 | Enkripsi | Algoritma benar, tetapi kunci induk tidak bisa diputar penuh | `keys:rewrap` | `penguatan.test.ts`, `inti.test.ts` | FIXED AND TESTED |
| 9 | Perlindungan kunci penerbit | Tersegel dan tidak pernah keluar lewat API | Prosedur kebocoran ditulis | `kredensial.test.ts` | PARTIALLY FIXED (belum HSM/KMS) |
| 10 | Privasi dan log | Sudah baik, tanpa masa simpan dan tanpa hapus akun | Keduanya ditambahkan | `penguatan.test.ts`, `kredensial.test.ts` | FIXED AND TESTED |
| 11 | Pemisahan pemilik dan penulis | Ada, tetapi hanya dijaga skrip | Dijaga kontrak | `VerityAnchor.t.sol` | FIXED, BUT EXTERNAL VERIFICATION PENDING |
| 12 | Validasi dan invarian kontrak | Penulis yang bocor bisa mematikan kontrak dengan satu transaksi | `MAX_GROWTH` | `VerityAnchor.t.sol`, Slither | FIXED, BUT EXTERNAL VERIFICATION PENDING |
| 13 | Keamanan pemasangan | ID jaringan sudah dicek, jaringan utama tidak dicegah | Jaringan utama harus diizinkan dengan sengaja, kontrak dibaca ulang | `jaringan.uji.ts`, `rantai.uji.ts` | FIXED AND TESTED (lokal) |
| 14 | Skala pohon Merkle | Terbukti: semua daun dihitung ulang tiap checkpoint | Simpul disimpan | `penguatan.test.ts`, `migrasi.test.ts`, [pengukuran](../testing/PERFORMANCE_BENCHMARKS.md) | FIXED AND TESTED |
| 15 | Type Metadata | Terbukti: `vct` menunjuk alamat yang tidak ada | `/vct/:id/:versi` | `pemegang.test.ts` | FIXED AND TESTED |
| 16 | Interoperabilitas | Belum ada bukti | Diuji dengan pustaka pihak ketiga | `pemegang.test.ts` | PARTIALLY FIXED (belum dengan dompet sungguhan) |
| 17 | Kerentanan dependency | Terbukti: GHSA-mrhx-c7xc-m3w5 lewat Hardhat | `zod` 4.6.7 | `npm audit`: 0 | FIXED AND TESTED |
| 18 | Versi Zod berbeda | Terbukti: 3.25.76 dan 4.6.7 | Disamakan | `npm ls zod` | FIXED AND TESTED |
| 19 | Kebijakan dependency | Tidak ada | Dependabot, audit di CI, [kebijakan](DEPENDENCY_AUDIT.md) | `.github/` | FIXED AND TESTED |
| 20 | Keamanan API | Sudah baik, dengan celah kecil | Batas laju status, batas waktu koneksi, proxy berlapis | `penguatan.test.ts` | FIXED AND TESTED |
| 21 | Keamanan antarmuka | Sudah baik: CSP tanpa skrip sebaris | Tautan luar diperiksa dua kali | Uji browser | ALREADY FIXED AND VERIFIED |
| 22 | Aksesibilitas | Terbukti: tombol tanpa nama di HP, kontras kurang | Diperbaiki | axe-core di 16 layar, dua tema | FIXED AND TESTED |
| 23 | Integritas database | Sudah baik | Penjaga tambahan untuk simpul dan riwayat | `penguatan.test.ts`, PostgreSQL 18 | ALREADY FIXED AND VERIFIED |
| 24 | Migrasi | Bernomor dan berchecksum | Uji naik versi | `migrasi.test.ts` | FIXED AND TESTED |
| 25 | Cadangan dan pemulihan | Terbukti: tidak ada | Alat cadangan terenkripsi dan uji pemulihan | `server/ops/uji-postgres.sh` | FIXED AND TESTED (lokal dan CI, belum di hosting) |
| 26 | GitHub Actions | Terbukti: tidak ada | `.github/workflows/ci.yml` | [TEST_RESULTS.md](../testing/TEST_RESULTS.md) | FIXED AND TESTED |
| 27 | `LICENSE` | Terbukti: tidak ada. Kontrak tertulis MIT | Kontrak menjadi `UNLICENSED`, lisensi tidak dipilihkan | README | BLOCKED BY OWNER DECISION |
| 28 | Mutu PRD | Terbukti: 97% barisnya sama di banyak PRD | [Pemetaan PRD ke kode](../PRD_TRACEABILITY.md) | Dokumen itu | PARTIALLY FIXED |

## Temuan baru

| No | Temuan | Tingkat | Bagian | Perbaikan | Risiko tersisa |
|---|---|---|---|---|---|
| N1 | Setiap percobaan masuk memakai 128 MB memori tanpa batas, jadi beberapa permintaan saja bisa mematikan server 512 MB | Tinggi | `crypto.ts` | Paling banyak 2 hitungan bersamaan, antrean 40, sisanya dijawab 503 | Banjir permintaan tetap bisa memperlambat orang masuk |
| N2 | Docker image tidak bisa dibangun karena pemeriksa bahasa membaca folder server yang tidak disalin | Tinggi (operasional) | `Dockerfile` | Folder disalin | Tidak ada, dibangun di CI |
| N3 | Siapa pun bisa mengunci akun orang dengan 10 kali salah sandi | Sedang | `auth.ts` | Batas ketat per alamat dan akun, longgar per akun | Serangan dari banyak alamat masih bisa mencapai 100 percobaan |
| N4 | Kunci penulis yang bocor bisa mematikan kontrak selamanya | Sedang | `VerityAnchor.sol` | `MAX_GROWTH` memberi pemilik waktu untuk menjeda | Pemilik harus cepat bertindak |
| N5 | JWKS dan metadata penerbit yang dibekukan tetap dilayani, jadi pihak ketiga masih menganggapnya sah | Sedang | `public.ts` | Hanya untuk penerbit terverifikasi | Pihak ketiga bisa menyimpan salinan sampai 1 jam |
| N6 | Surel tidak akan terkirim di Render gratis karena port SMTP ditutup | Sedang | `mail.ts` | Pengiriman lewat HTTPS (Brevo) | Terbukti terkirim dengan akun Brevo di situs publik |
| N7 | Kunci induk lama tidak bisa dipensiunkan | Sedang | `kunci.ts` | `keys:rewrap` | `INDEX_KEY` tetap tidak bisa diganti |
| N8 | `verifyLog` menghitung ulang semua daun untuk setiap checkpoint | Sedang | `log.ts` | Satu kali hitung untuk semua checkpoint | Waktu tetap naik sebanding jumlah daun |
| N9 | Alamat pengirim salah di balik lebih dari satu proxy, sehingga semua orang berbagi batas laju | Rendah | `http.ts` | `TRUST_PROXY` berisi jumlah proxy | Harus dicocokkan setelah dipasang |
| N10 | Hasil pemeriksaan lama masih tampil saat halaman Verifikasi dibuka lagi | Rendah | `Verify.tsx` | Dikosongkan | Tidak ada |

## Audit menyeluruh, branch `feat/audit-menyeluruh`

Uji ada di `server/test/aman.test.ts` kecuali disebut lain.

| No | Temuan | Tingkat | Perbaikan | Risiko tersisa |
|---|---|---|---|---|
| A1 | Organisasi yang belum disetujui bisa mengirim undangan dengan nama karangan dari alamat resmi, sampai 250 surel per hari per akun | Tinggi | Mengundang baru terbuka setelah disetujui | Admin harus menunggu sebelum mengajak rekan |
| A2 | Tidak ada faktor kedua untuk akun yang bisa menerbitkan | Tinggi | TOTP, kode pemulihan, kabar surel, `mfa:reset` | Belum diwajibkan, passkey belum ada |
| A3 | Sesi yang dicuri bisa menerbitkan tanpa kata sandi selama sesinya hidup, padahal mencabut memintanya | Tinggi | Konfirmasi tiap 60 menit | Jendela satu jam |
| A4 | Pendaftaran bisa membanjiri kotak masuk orang dari banyak alamat internet | Sedang | Lima per jam per surel | Jatah harian pengirim |
| A5 | Perubahan keamanan akun tidak diberitahukan dan tidak masuk jejak audit | Sedang | Surel untuk sandi, dua langkah, dan ikatan, serta catatan audit | Tidak ada |
| A6 | Pengguna tidak bisa mengunduh atau memperbaiki datanya, dan persetujuannya tidak dicatat | Sedang (hukum) | Unduh data, ubah nama, versi persetujuan | Ganti surel belum ada |
| A7 | Tidak ada kebijakan privasi dan ketentuan layanan | Sedang (hukum) | Dua halaman, tiga bahasa | Belum ditinjau ahli hukum |
| A8 | Masa berlaku melompat: 31 Januari + 1 bulan menjadi 3 Maret | Rendah | `addMonths` di server dan antarmuka | Kredensial lama tidak diubah |
| A9 | Membuat templat, mengubah status, dan mengganti kunci tidak dibatasi | Rendah | Batas laju | Tidak ada |
| A10 | Surel yang gagal hanya terlihat dengan membuka database | Rendah | Pengelolaan, Keadaan server | Belum ada peringatan otomatis |
| A11 | Tidak ada lint, pemindaian image, SBOM, atau kunci digest image | Sedang | Semuanya masuk CI | CodeQL perlu dinyalakan pemilik |
| A12 | API tidak terdokumentasi | Rendah | OpenAPI, dicocokkan dengan server di `kontrak-api.test.ts` | Tidak ada |
| A13 | 96% baris PRD sama, dan sebagian besar tidak punya status | Rendah | Syarat umum dijadikan satu berkas, 120 status diperiksa CI | Tidak ada |
| A15 | Image Docker membawa `npm` dengan kerentanan tinggi atau kritis yang sudah ada perbaikannya | Sedang | `npm`, `npx`, `corepack`, dan `yarn` dibuang dari image akhir. Pemindaian CI bersih | Situs publik di Vercel perlu dipasang ulang |
| A16 | Animasi QR sebanding dengan ukurannya, jadi kode panjang terpotong lebih dari 2 detik | Sedang | Selesai dalam 0,5 detik, kerapatan dikurangi, dan dibaca dari tangkapan layar di `e2e/uji.ts` | Belum dicoba dengan banyak jenis kamera |
| A14 | Kode pemulihan langsung hilang setelah dua langkah aktif | Tinggi | Ketahuan uji browser **sebelum** digabung, lalu diperbaiki | Tidak ada |
