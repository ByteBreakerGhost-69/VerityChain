# Laporan pengujian

**Bahasa Indonesia** · [English](TEST_REPORT.en.md) · [简体中文](TEST_REPORT.zh-CN.md)

Dijalankan 1 Januari 2027 di Ubuntu 26.04.1 (WSL 2), Node.js 24.24.0, npm 11.21.3.

## Ringkasan

| Pengujian | Perintah | Hasil |
|---|---|---|
| Tipe backend | `npm --prefix server run check` | LOLOS |
| Backend | `npm --prefix server test` | LOLOS, 30 dari 30 |
| Tipe, terjemahan, dan build frontend | `npm --prefix web run build` | LOLOS, semua kalimat ada dalam tiga bahasa |
| Smart contract | `npm --prefix contracts test` | LOLOS, 12 dari 12 |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | LOLOS, 12 dari 12 |
| Seluruh alur lewat browser | `npm --prefix e2e test` | LOLOS, 28 dari 28 |
| Deployment publik Base Sepolia | tidak dijalankan | **BLOCKED**: ETH uji belum tersedia |

## Yang diuji lewat browser

Membuat akun, mengajukan dan menyetujui organisasi, membuat templat, menerbitkan, menerima di dompet, berbagi sebagian, memeriksa sebagai tamu, catatan blockchain lokal, mencabut, pembatasan akses, tampilan di lebar 320 sampai 1366 piksel, server mati, keutuhan jejak audit, serta tidak adanya kalimat yang belum diterjemahkan dalam bahasa Inggris dan Mandarin.

Di mode jendela terlihat, konfirmasi surel dikirim lewat API supaya token tidak muncul di layar. Halaman konfirmasinya sendiri diuji di mode biasa.

## Kesalahan yang ditemukan

| Kesalahan | Status |
|---|---|
| Kalau pengguna membuka halaman lain lalu segera kembali, alamat sudah berganti tetapi layar tetap di halaman sebelumnya. Membuat uji browser kadang gagal | Diperbaiki di `web/src/router.tsx`. Uji khusus ditambahkan: gagal pada kode lama, lolos pada kode baru |
| Riwayat menampilkan "tercatat di blockchain" sebelum "masuk log" saat jam blok tertinggal | Diperbaiki sebelumnya, lihat [LAPORAN-UJI-LOKAL.md](../LAPORAN-UJI-LOKAL.md) |
| Bilah atas terlalu lebar di HP kecil setelah tombol bahasa ditambahkan | Diperbaiki, diperiksa pada lebar 320 sampai 1366 piksel dalam tiga bahasa |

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
- Terjemahan Inggris dan Mandarin belum ditinjau penutur asli.
