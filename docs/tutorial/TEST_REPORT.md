# Laporan pengujian

Dijalankan 1 Januari 2027 dari clone baru di Ubuntu 26.04.1 (WSL 2), Node.js 24.24.0, npm 11.21.3. Kode: commit `4cd40c2` ditambah folder `e2e/` dan perbaikan perpindahan halaman di `web/src/router.tsx`.

Semua uji di tabel, kecuali mode jendela terlihat, dijalankan lagi saat merekam [video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4) dari commit `a1895ca`, dengan hasil yang sama: 29, 12, 12, dan 23 lolos, tanpa kegagalan. Lama pengujian di tabel berasal dari persiapan.

## Ringkasan

| Pengujian | Perintah | Hasil | Lama |
|---|---|---|---|
| Tipe backend | `npm --prefix server run check` | LOLOS | beberapa detik |
| Backend | `npm --prefix server test` | LOLOS, 29 dari 29 | 56 detik |
| Tipe dan build frontend | `npm --prefix web run build` | LOLOS | 4 detik |
| Smart contract | `npm --prefix contracts test` | LOLOS, 12 dari 12 | 8 detik |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | LOLOS, 12 dari 12 | 26 detik |
| Seluruh alur lewat browser | `npm --prefix e2e test` | LOLOS, 23 dari 23 | 138 detik |
| Seluruh alur, jendela terlihat | `npm --prefix e2e run test:tampil` | LOLOS, 23 dari 23 | 177 detik |
| Deployment publik Base Sepolia | tidak dijalankan | **BLOCKED**: ETH uji belum tersedia | |

## Yang diuji lewat browser

Membuat akun, mengajukan dan menyetujui organisasi, membuat templat, menerbitkan, menerima di dompet, berbagi sebagian, memeriksa sebagai tamu, catatan blockchain lokal, mencabut, pembatasan akses, tampilan di lebar 320 sampai 1366 piksel, server mati, dan keutuhan jejak audit.

Di mode jendela terlihat, konfirmasi surel dikirim lewat API supaya token tidak muncul di layar. Halaman konfirmasinya sendiri diuji di mode biasa.

## Kesalahan yang ditemukan

| Kesalahan | Status |
|---|---|
| Kalau pengguna membuka halaman lain lalu segera kembali, alamat sudah berganti tetapi layar tetap di halaman sebelumnya. Membuat uji browser kadang gagal | Diperbaiki di `web/src/router.tsx`. Uji khusus ditambahkan: gagal pada kode lama, lolos pada kode baru |
| Riwayat menampilkan "tercatat di blockchain" sebelum "masuk log" saat jam blok tertinggal | Diperbaiki sebelumnya, lihat [LAPORAN-UJI-LOKAL.md](../LAPORAN-UJI-LOKAL.md) |

## Peringatan yang masih ada

`npm --prefix contracts ci` melaporkan 3 kerentanan tingkat tinggi. Asalnya zod versi lama yang dibawa Hardhat ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)). Hardhat hanya dipakai untuk membangun dan menguji kontrak, tidak ikut ke server. Perbaikan otomatis dari npm menurunkan Hardhat ke versi 2, jadi belum diterapkan. `server`, `web`, dan `e2e` melaporkan 0 kerentanan.

## Jaringan yang dipakai

Uji blockchain memakai Hardhat di `127.0.0.1` dengan ID rantai 31337 dan akun uji bawaan Hardhat. Tidak ada dana sungguhan dan tidak ada transaksi publik. Hasil ini **tidak** membuktikan kontrak sudah terpasang atau berjalan di Base Sepolia.

## Belum diuji

- Base Sepolia dan MetaMask asli.
- HP sungguhan. Ukuran HP hanya ditiru di browser.
- Safari dan Firefox pada putaran ini.
- Audit keamanan oleh pihak independen.
- Isi khusus ijazah dan transkrip nilai, karena belum dibuat.
- Uji komponen frontend terpisah, karena belum ada.
