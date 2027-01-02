# Strategi pengujian

| Lapisan | Perintah | Isi |
|---|---|---|
| Backend | `npm --prefix server test` | kriptografi, akun, izin, kredensial, ikatan pemegang, interoperabilitas, log, migrasi, kontak, dukungan |
| PostgreSQL asli | `bash server/ops/uji-postgres.sh` | uji yang sama di PostgreSQL 18, cadangan, pemulihan |
| Kontrak | `npm --prefix contracts test` | unit, acak, invarian, penjaga jaringan |
| Server dan rantai | `npm --prefix server run test:chain` | Hardhat lokal, termasuk RPC mati dan reorganisasi |
| Browser | `npm --prefix e2e test` | seluruh alur, navigasi, ganti bahasa di tempat, menu HP, tiga bahasa, 320 sampai 1366 piksel, WCAG 2.1 AA |
| Docker | `bash server/ops/uji-docker.sh` | mode produksi, bukan root, berhenti rapi |
| Kinerja | `npm --prefix server run bench` | log Merkle |

Tanpa mengunduh Chromium, uji browser bisa memakai Edge atau Chrome yang sudah ada lewat `UJI_CHANNEL=msedge` atau `UJI_CHANNEL=chrome`.

Aturan: setiap perbaikan keamanan punya uji yang gagal kalau perbaikannya dicabut, dan penolakan diuji, bukan hanya alur yang berhasil. Uji tidak memakai rahasia, jaringan publik, atau dana sungguhan.

**Yang tidak tercakup:** Safari, Firefox, HP sungguhan, beban besar, pengiriman surel sungguhan, dan uji penetrasi dari luar. Frontend belum punya uji komponen terpisah.
