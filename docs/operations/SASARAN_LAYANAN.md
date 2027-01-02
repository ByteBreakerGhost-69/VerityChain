# Sasaran layanan

Sasaran untuk masa beta di hosting gratis, **bukan janji kepada pengguna**. Pengukuran otomatis belum ada.

| Yang diukur | Sasaran | Cara memeriksa sekarang |
|---|---|---|
| Situs menjawab | 99% per bulan | `/healthz` |
| Memeriksa kredensial, 95% permintaan | di bawah 1 detik saat server sudah bangun | `ms` di log Vercel |
| Server baru bangun | di bawah 5 detik | sama |
| Surel keluar | 95% dalam 1 menit | Pengelolaan, **Keadaan server** |
| Log ditandatangani | 99% dalam 10 menit | sama |
| Hasil pemeriksaan salah | nol | `audit:verify` tiap minggu |
| Data yang boleh hilang (RPO) | 24 jam | **belum terpenuhi** sampai pemilik memasang [jadwal hariannya](../deployment/BACKUP_AND_RECOVERY.md) |
| Waktu pulih (RTO) | 4 jam | pernah dicoba sekali di komputer lokal |

**Batas yang perlu diperhatikan:** Brevo gratis 300 surel per hari, Neon dan Vercel paket gratis, dan log Vercel hanya 1 jam. Kalau salah satunya sering tersentuh, hosting gratis sudah tidak cukup.

Peringatan otomatis yang disarankan: pemantau gratis yang membuka `/healthz` tiap 5 menit. Jangan memakai `/readyz`, karena membuat database tidak pernah tidur.
