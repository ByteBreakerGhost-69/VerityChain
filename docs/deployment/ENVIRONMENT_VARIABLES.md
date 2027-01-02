# Variabel lingkungan

Contoh kosongnya ada di `server/.env.example`. Tidak ada satu pun yang masuk ke kode peramban. Nilai kontak dan dukungan memang ditampilkan ke publik lewat `/api/site`.

| Variabel | Wajib | Rahasia | Isi |
|---|---|---|---|
| `NODE_ENV` | ya | | `production` |
| `APP_ORIGIN` | ya | | alamat https situs, tanpa garis miring di akhir. Jangan diganti setelah ada kredensial |
| `DATABASE_URL` | ya | **ya** | alamat PostgreSQL |
| `MASTER_KEYS` | ya | **ya** | `id:base64`, yang pertama dipakai untuk data baru |
| `INDEX_KEY` | ya | **ya** | tidak pernah diganti |
| `SMTP_URL` atau `BREVO_API_KEY` | salah satu | **ya** | pengirim surel |
| `MAIL_FROM` | ya | | `Nama <alamat terverifikasi>` |
| `PORT` | | | bawaan 8787, Render mengisinya sendiri |
| `TRUST_PROXY` | | | jumlah proxy di depan server, bawaan 0 |
| `DB_POOL_MAX` | | | bawaan 12, pakai 5 di Neon gratis |
| `CHAIN_*` | | `CHAIN_WRITER_KEY` | semua diisi atau semua kosong, lihat [BLOCKCHAIN.md](../BLOCKCHAIN.md) |
| `CONTACT_*` | | | lihat [kontak](../features/CONTACT_AND_CONNECT.md) |
| `DONATE_*` | | | lihat [dukungan](../features/DONATION_SYSTEM.md) |
| `BACKUP_KEY` | untuk cadangan | **ya** | simpan di luar server, terpisah dari berkas cadangan |

Server menolak menyala kalau yang wajib kosong, kuncinya salah bentuk, atau `APP_ORIGIN` bukan https.
