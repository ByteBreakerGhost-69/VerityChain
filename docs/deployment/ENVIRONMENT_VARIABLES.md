# Variabel lingkungan

Contoh kosongnya ada di `server/.env.example`. Tidak ada satu pun yang masuk ke kode peramban. Nilai kontak dan dukungan memang ditampilkan ke publik lewat `/api/site`.

| Variabel | Wajib | Rahasia | Isi |
|---|---|---|---|
| `NODE_ENV` | ya | | `production` |
| `APP_ORIGIN` | ya | | alamat https situs, tanpa garis miring di akhir. Jangan diganti setelah ada kredensial |
| `DATABASE_URL` | ya | **ya** | alamat PostgreSQL |
| `MASTER_KEYS` | ya | **ya** | `id:base64`, yang pertama dipakai untuk data baru |
| `INDEX_KEY` | ya | **ya** | tidak pernah diganti |
| `SMTP_URL` atau `BREVO_API_KEY` | salah satu, atau `MAIL_PAUSED` | **ya** | pengirim surel |
| `MAIL_PAUSED` | | | `1` berarti belum ada pengirim surel: pendaftaran, undangan, dan lupa sandi ditutup terus terang |
| `MAIL_FROM` | kalau ada pengirim | | `Nama <alamat terverifikasi>` |
| `PORT` | | | bawaan 8787, isi `8787` juga di Vercel |
| `INLINE_JOBS` | di Vercel | | `1` menyelesaikan pekerjaan latar di dalam permintaan |
| `OID4VCI` | | | `1` mengizinkan dompet pihak lain menerima kredensial, lihat [interoperabilitas](../security/INTEROPERABILITY_REPORT.md) |
| `TRUST_PROXY` | | | jumlah proxy di depan server, bawaan 0, `1` di Vercel |
| `DB_POOL_MAX` | | | bawaan 12, pakai 5 di Neon gratis |
| `CHAIN_*` | | `CHAIN_WRITER_KEY` | semua diisi atau semua kosong, lihat [BLOCKCHAIN.md](../BLOCKCHAIN.md) |
| `CONTACT_*` | | | lihat [kontak](../features/CONTACT_AND_CONNECT.md) |
| `DONATE_*` | | | lihat [dukungan](../features/DONATION_SYSTEM.md) |
| `BACKUP_KEY` | untuk cadangan | **ya** | simpan di luar server, terpisah dari berkas cadangan |

Server menolak menyala kalau yang wajib kosong, kuncinya salah bentuk, atau `APP_ORIGIN` bukan https.
