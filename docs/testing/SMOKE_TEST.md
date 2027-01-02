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
| Pendaftaran dan lupa sandi ditutup terus terang saat belum ada pengirim surel, dijawab 503 | lolos, sebelum Brevo dipasang |
| Masuk dengan akun yang tidak ada ditolak, permintaan dari situs lain ditolak | lolos |
| Batas laju tetap berlaku walau alamat internetnya dipalsukan: percobaan ke-11 dijawab 429 | lolos |
| Kode yang tidak ada tidak disebut sah | lolos |
| Header keamanan, API tanpa CORS, tanpa permintaan ke pihak lain, tanpa galat di konsol | lolos |
| WebKit 27.2 ukuran iPhone dan laptop, serta Firefox 162: lima halaman, periksa kode, ganti bahasa, dan penyimpanan kunci perangkat | lolos |

## Alur akun dan kredensial

Dijalankan pemilik project pada 2 Januari 2027 dengan dua akun dan data uji, setelah Brevo dipasang. Hasil di layar dilaporkan pemilik; keadaan di database diperiksa terpisah.

| Diperiksa | Hasil |
|---|---|
| Daftar, surel konfirmasi sampai, akun aktif | lolos |
| Memberi akses pengelola lewat CLI, tercatat di jejak audit | lolos |
| Ajukan organisasi dengan akun lain, lalu setujui. Kunci penerbit dibuat | lolos |
| Buat templat dan terbitkan. Sidik masuk log dan checkpoint | lolos |
| Bagikan bukti dan periksa kodenya | lolos |
| Cabut, lalu periksa ulang: "Dicabut oleh penerbit" | lolos |
| Lupa kata sandi: tautan dipakai sekali, semua sesi lama tertutup, masuk lagi | lolos |
| Undangan anggota: surel sampai, diterima akun yang benar, peran Auditor tercatat | lolos |
| `audit:verify` terhadap database publik: jejak audit dan log transparansi utuh | lolos |

## Belum diperiksa di situs publik

- Bukti langsung yang dijawab dari perangkat pemegang
- `/api/admin/network`, untuk mencocokkan `TRUST_PROXY`
