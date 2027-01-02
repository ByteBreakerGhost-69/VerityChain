# Kontak

Halaman `#/kontak`. Semua alamat berasal dari variabel lingkungan server, diperiksa di `server/src/situs.ts`, lalu dikirim lewat `/api/site`.

Kanal yang disetujui pemilik untuk beta publik: WhatsApp, WeChat, Telegram, surel, GitHub, dan LinkedIn. Nilainya diisi di Vercel, bukan di kode. WeChat ditampilkan sebagai ID yang bisa disalin karena kode QR-nya belum ada. Pesan awal WhatsApp, kanal dan grup Telegram, serta surel bisnis, dukungan, dan keamanan sengaja dikosongkan.

Tanpa isian apa pun, yang tampil hanya repositori GitHub resmi.

| Variabel | Contoh bentuk |
|---|---|
| `CONTACT_WHATSAPP` | nomor dengan kode negara, `628...` |
| `CONTACT_WHATSAPP_TEXT` | pesan awal, opsional |
| `CONTACT_WECHAT_ID` | ID WeChat |
| `CONTACT_WECHAT_QR` | tautan `https://u.wechat.com/...` dari kode QR-mu |
| `CONTACT_TELEGRAM`, `CONTACT_TELEGRAM_CHANNEL`, `CONTACT_TELEGRAM_GROUP` | `@nama` atau `https://t.me/...` |
| `CONTACT_EMAIL`, `_BUSINESS`, `_SUPPORT`, `_SECURITY` | alamat surel |
| `CONTACT_GITHUB` | nama pengguna |
| `CONTACT_LINKEDIN` | `https://www.linkedin.com/in/...` |

- Kanal yang kosong tidak tampil. Kanal yang salah dimatikan dan alasannya muncul di log server, tanpa mengganggu yang lain.
- Hanya https dan `mailto:` ke domain yang semestinya. `javascript:`, domain tiruan, dan alamat dengan nama pengguna ditolak.
- Mengisi `CONTACT_EMAIL_SECURITY` juga membuka `/.well-known/security.txt`.

Tidak ada formulir kontak. Formulir menambah data pribadi yang harus dijaga, sedangkan tautan langsung sudah cukup.
