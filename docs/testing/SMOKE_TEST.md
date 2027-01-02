# Uji asap situs publik

https://verity-chain.vercel.app, 2 Januari 2027, dengan Edge di Windows dan data contoh.

| Diperiksa | Hasil |
|---|---|
| `/healthz` dan `/readyz`, termasuk sambungan ke Neon | lolos |
| Tujuh halaman di 1366, 768, dan 390 piksel: pas di layar | lolos |
| Aksesibilitas tanpa pelanggaran serius. Kontras beranda sempat ditandai di tengah animasi, lalu lolos setelah animasinya selesai di tema terang, gelap, Biasa, dan Pixel | lolos |
| Bahasa mengikuti lokasi: Jakarta, Shanghai, London | lolos |
| Kontak: enam tujuan sesuai isian pemilik, ID WeChat bisa disalin | lolos |
| Dukungan: dua cara tertutup, tanpa alamat atau kode QR | lolos |
| Pendaftaran dan lupa sandi ditutup terus terang, dijawab 503 | lolos |
| Masuk dengan akun yang tidak ada ditolak, permintaan dari situs lain ditolak | lolos |
| Batas laju tetap berlaku walau alamat internetnya dipalsukan: percobaan ke-11 dijawab 429 | lolos |
| Kode yang tidak ada tidak disebut sah | lolos |
| Header keamanan, API tanpa CORS, tanpa permintaan ke pihak lain, tanpa galat di konsol | lolos |

## Belum diperiksa di situs publik

Semua ini butuh akun, sedangkan pendaftaran ditutup sampai surel siap. Verifikasi surel tidak dilewati hanya supaya ujinya bisa berjalan.

- Daftar, konfirmasi, dan masuk
- Terbitkan, bagikan, periksa, cabut, dan bukti langsung
- Bukti Merkle dan jejak audit untuk kredensial sungguhan di situs itu
- `/api/admin/network`, karena belum ada pengelola

Alur yang sama sudah lolos lewat browser di komputer lokal dan di PostgreSQL 18, lihat [hasil uji](TEST_RESULTS.md).
