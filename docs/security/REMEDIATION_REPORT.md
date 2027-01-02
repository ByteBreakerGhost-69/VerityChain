# Laporan perbaikan

Branch `hardening/public-beta`, dari `116ae27`. `main` tidak diubah.

| Commit | Isi |
|---|---|
| `3fb3289` | Ikatan pemegang, metadata, log Merkle, kontrak, autentikasi, masa simpan, kunci, zod |
| `5967de4` | Antarmuka bukti langsung, Kontak, Dukung, CI, Docker, Render, cadangan |
| `6089f4c` dan sesudahnya | Aksesibilitas, CI, dokumen |

## Perubahan penting

**Ikatan pemegang** (`sdjwt.ts`, `credentials.ts`, `routes/wallet.ts`, `routes/public.ts`, `web/src/perangkat.ts`). Sebelumnya siapa pun yang memegang kode atau berkas kredensial bisa menunjukkannya. Sekarang pemeriksa bisa membuat permintaan `RQ-`, dan hanya perangkat yang menyimpan kunci pemegang yang bisa menjawabnya.

**Log Merkle** (`merkle.ts`, `log.ts`, migrasi `004`). Simpul pohon disimpan dan dijaga pemicu "hanya bisa ditambah". Akar dan bukti tidak berubah bentuk, jadi bukti lama tetap berlaku.

**Kontrak** (`VerityAnchor.sol`). Belum pernah terpasang di jaringan publik, jadi tidak ada migrasi.

**Autentikasi** (`crypto.ts`, `routes/auth.ts`). Ganti kata sandi, hapus akun, batas memori scrypt, dan batas laju yang tidak bisa dipakai untuk mengunci orang lain.

**Kontak dan dukungan** (`situs.ts`). Lihat [kontak](../features/CONTACT_AND_CONNECT.md) dan [dukungan](../features/DONATION_SYSTEM.md).

## Kompatibilitas

- Migrasi `004_penguatan.sql` berjalan otomatis saat server menyala dan tidak bisa dibalik. Cadangkan database dulu.
- Kredensial lama tetap berlaku. Mengikatnya opsional.
- `TRUST_PROXY=1` tetap berarti satu proxy.
- Berkas ekspor yang diunduh sebelum kredensial diikat akan terbaca dicabut.

## Yang belum selesai

1. Kunci penerbit masih dipakai di proses aplikasi. Server yang dikuasai penuh bisa menandatangani.
2. Belum ada audit independen, uji dengan dompet pihak ketiga sungguhan, dan tinjauan hukum.
3. Belum terpasang di hosting mana pun.
