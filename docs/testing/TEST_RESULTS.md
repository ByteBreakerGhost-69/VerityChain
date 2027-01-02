# Hasil uji

2 Januari 2027, branch `feat/cadangan-dan-ijazah`. Ringkasan audit dan tindak lanjutnya ada di [laporan audit](../audit/LAPORAN_AUDIT.md).

| Kelompok | Lolos | Gagal | Dilewati | Di mana |
|---|---:|---:|---:|---|
| Backend, database tertanam | 82 | 0 | 0 | lokal dan CI |
| Backend, PostgreSQL 18 di CI | lolos | 0 | 0 | CI |
| Backend, PostgreSQL 18 di Neon Singapore | 50 | 0 | 0 | dari laptop, sebelum mode `INLINE_JOBS` ditambahkan |
| Cadangan dan pemulihan | lolos | | | lokal dan CI |
| Smart contract | 16 | 0 | 0 | lokal dan CI |
| Penjaga jaringan utama | 1 | 0 | 0 | lokal dan CI |
| Server dengan Hardhat lokal | 12 | 0 | 0 | lokal dan CI |
| Seluruh alur lewat browser | 61 | 0 | 0 | Edge di Windows, Chromium di CI |
| Docker Compose mode produksi | lolos | | | CI saja |
| Slither | lolos, 3 pemeriksa dikecualikan | | | lokal dan CI |
| Kerentanan npm | 0 di empat folder | | | lokal dan CI |
| Rahasia di riwayat Git | tidak ditemukan | | | CI |
| Lint (oxlint) | bersih | | | lokal dan CI |
| Kerentanan di image Docker | 0 tinggi atau kritis yang sudah ada perbaikannya | | | CI |
| PRD dan OpenAPI cocok dengan kode | lolos | | | lokal dan CI |
| Terjemahan | 962 kalimat lengkap dalam tiga bahasa | | | saat build |

[Semua run CI](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml)

Uji PostgreSQL adalah bagian dari uji backend yang sama, dijalankan di database yang berbeda. Jangan dijumlahkan.

## Sempat gagal, lalu dibetulkan

| Gagal | Penyebab | Jenis |
|---|---|---|
| Halaman kredensial menampilkan "belum diikat" setelah menjawab | data tidak disegarkan | cacat aplikasi |
| Hasil lama tetap tampil di Verifikasi | keadaan tidak dikosongkan | cacat aplikasi |
| Tombol tanpa nama di HP, kontras, dan tabel yang tidak bisa digulir dengan papan ketik | aksesibilitas | cacat aplikasi |
| Simpul log yang rusak tidak terlihat oleh `audit:verify` | hanya sebagian simpul dibandingkan | cacat versi awal perbaikan ini |
| Pendaftaran gagal di CI | uji mengisi formulir sebelum halamannya berganti | cacat uji |
| Kontras kadang gagal | diukur di tengah animasi | cacat uji |
| Uji Docker menolak menyala | `MAIL_FROM` belum diisi setelah aturannya diperketat | cacat uji |
| Pemindai rahasia berhenti di `7acef1c` | kata sandi contoh ditulis langsung di skrip uji. Sekarang dibuat acak, dan satu temuan lama itu dikecualikan di `.gitleaksignore` | temuan palsu |
| Uji backend gagal di satu dari dua run CI | lognya tidak bisa dibaca tanpa masuk. Dugaan: dua uji baru yang menuntut selisih waktu sangat sempit, dan keduanya sudah diperkuat | dugaan, belum dipastikan |
| Situs publik bisa menampilkan versi lama setelah pembaruan | tanggal berkas di image selalu sama, jadi CDN menjawab 304 | cacat aplikasi, ditemukan di situs publik |
| Satu server berhenti saat pertama menyala | beberapa server membuat tabel migrasi bersamaan. Kode lama gagal 3 dari 24 kali, kode baru 0 dari 24 | cacat aplikasi, ditemukan di situs publik |
| Membuka menu bahasa dengan papan ketik memulai dari bahasa pertama, bukan yang sedang dipakai | pencarian elemen mengikuti urutan halaman | cacat aplikasi, ketahuan sebelum digabung |
| Panduan hijau "Bukti cocok dan masih berlaku" bisa dikira hasil pemeriksaan | tampil di dekat hasil tanpa keterangan | cacat rancangan, ketahuan sebelum digabung |
| Label mozaik dan sidik untuk pembaca layar selalu berbahasa Indonesia | ditulis langsung di kode | cacat lama |
| Kode pemulihan dua langkah langsung tertutup sendiri | penutupan jendela sebelumnya ikut mereset | cacat aplikasi, ketahuan sebelum digabung |
| QR panjang terpotong lingkaran di HP | animasinya sebanding dengan ukuran kode | cacat aplikasi, ketahuan dari gambar, bukan dari uji |
| Pemindaian image gagal | `npm` bawaan image dasar | celah di dependency |
| Bilah atas melebar di 390 piksel ke bawah | tombol Masuk tidak muat | cacat aplikasi, ketahuan sebelum digabung |

## Belum diuji

- HP sungguhan dan aplikasi Safari asli. Mesin WebKit 27.2 (ukuran iPhone dan laptop) dan Firefox 162 sudah lolos untuk halaman publik di [uji asap](SMOKE_TEST.md), bukan untuk alur akun
- Di situs publik: bukti langsung, dan semua yang baru di branch ini. Yang sudah diperiksa di sana ada di [uji asap](SMOKE_TEST.md)
- Base Sepolia dan MetaMask sungguhan. Pemasangan publik tetap **BLOCKED** karena ETH uji belum tersedia
- Beban besar dan uji penetrasi dari luar
- Terjemahan Inggris dan Mandarin oleh penutur asli
