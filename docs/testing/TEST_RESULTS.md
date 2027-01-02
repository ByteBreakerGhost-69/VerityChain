# Hasil uji

2 Januari 2027, branch `hardening/public-beta`, kode pada commit `a2344c1`.

| Kelompok | Lolos | Gagal | Dilewati | Di mana |
|---|---:|---:|---:|---|
| Backend, database tertanam | 55 | 0 | 0 | lokal dan CI |
| Backend, PostgreSQL 18 | 47 | 0 | 0 | lokal dan CI |
| Cadangan dan pemulihan | lolos | | | lokal dan CI |
| Smart contract | 15 | 0 | 0 | lokal dan CI |
| Penjaga jaringan utama | 1 | 0 | 0 | lokal dan CI |
| Server dengan Hardhat lokal | 12 | 0 | 0 | lokal dan CI |
| Seluruh alur lewat browser | 38 | 0 | 0 | Edge di Windows, Chromium di CI |
| Docker Compose mode produksi | lolos | | | CI saja |
| Slither | lolos, 3 pemeriksa dikecualikan | | | lokal dan CI |
| Kerentanan npm | 0 di empat folder | | | lokal dan CI |
| Rahasia di riwayat Git | tidak ditemukan | | | CI |
| Terjemahan | 714 kalimat lengkap dalam tiga bahasa | | | saat build |

[CI yang hijau](https://github.com/ByteBreakerGhost-69/VerityChain/actions/runs/53225020914)

47 uji PostgreSQL adalah bagian dari 55 uji yang sama, dijalankan di database yang berbeda. Jangan dijumlahkan.

## Sempat gagal, lalu dibetulkan

| Gagal | Penyebab | Jenis |
|---|---|---|
| Halaman kredensial menampilkan "belum diikat" setelah menjawab | data tidak disegarkan | cacat aplikasi |
| Hasil lama tetap tampil di Verifikasi | keadaan tidak dikosongkan | cacat aplikasi |
| Tombol tanpa nama di HP, kontras, dan tabel yang tidak bisa digulir dengan papan ketik | aksesibilitas | cacat aplikasi |
| Simpul log yang rusak tidak terlihat oleh `audit:verify` | hanya sebagian simpul dibandingkan | cacat versi awal perbaikan ini |
| Pendaftaran gagal di CI | uji mengisi formulir sebelum halamannya berganti | cacat uji |
| Kontras kadang gagal | diukur di tengah animasi | cacat uji |

## Belum diuji

- Safari, Firefox, dan HP sungguhan
- Pemasangan di Render, Neon, dan pengiriman lewat Brevo
- Base Sepolia dan MetaMask sungguhan. Pemasangan publik tetap **BLOCKED** karena ETH uji belum tersedia
- Beban besar dan uji penetrasi dari luar
- Terjemahan Inggris dan Mandarin oleh penutur asli
