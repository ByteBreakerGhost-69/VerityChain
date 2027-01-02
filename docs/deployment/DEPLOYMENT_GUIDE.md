# Panduan pemasangan beta publik

**Status: terbuka di https://verity-chain.vercel.app sejak 2 Januari 2027.** Siapa pun bisa membuka dan memeriksa kode. Pendaftaran terbuka, dan surel dikirim lewat Brevo. Lihat [hasil uji asap](../testing/SMOKE_TEST.md).

Dokumentasi resmi dan akunnya diperiksa 2 Januari 2027.

| Bagian | Pilihan | Batas paket gratis | Keadaan |
|---|---|---|---|
| Antarmuka dan backend | [Vercel Container](https://vercel.com/docs/functions/runtimes/container), masih beta di Vercel | 4 jam CPU aktif, 360 GB-jam memori, 1 juta permintaan, dan 100 GB data per bulan. Berhenti setelah 5 menit sepi | Berjalan |
| PostgreSQL | [Neon](https://neon.com/docs/introduction/plans), Singapore | 1 GB, 100 CU-jam per bulan, tidur setelah 5 menit, pemulihan 6 jam ke belakang | Berjalan, keempat migrasi terpasang |
| Surel | [Brevo](https://developers.brevo.com/reference/send-transac-email) | 300 surel per hari, alamat pengirim harus diverifikasi | Berjalan. `MAIL_PAUSED` masih ada di Vercel tetapi tidak berpengaruh selama `BREVO_API_KEY` terisi |
| Blockchain | dikosongkan | | Menunggu ETH uji |

Kalau jatah Vercel habis, layanannya dijeda dan tidak menyala lagi sendiri. Tidak ada tagihan, tetapi juga tidak ada janji selalu menyala.

**Kenapa bukan Render?** Render meminta kartu bahkan untuk paket gratis, jadi pemasangannya dihentikan di situ. `render.yaml` tetap disimpan kalau nanti dibutuhkan.

**Kenapa antarmuka tidak dipisah?** Server sudah menyajikan antarmukanya. Dengan satu alamat, cookie sesi bisa dikunci ke situs itu dan tidak perlu CORS.

## Cara kerjanya di Vercel

Vercel membangun `Dockerfile` yang sama dengan yang diuji di CI, lalu membekukannya saat sepi. Karena itu `INLINE_JOBS=1` wajib: surel, checkpoint, dan pembersihan diselesaikan di dalam permintaan, bukan oleh pewaktu. Koneksi database yang lama diam diperiksa dulu sebelum dipakai. Vercel juga bisa menyalakan beberapa server sekaligus, jadi migrasi memakai kunci database.

Hanya `main` yang dipasang otomatis, lihat `vercel.json`.

## Langkah

1. **Alamat akhir** sudah ditentukan: `https://verity-chain.vercel.app`. Alamat ini ikut ditandatangani di setiap kredensial. Menggantinya setelah ada yang terbit membuat kredensial lama gagal diperiksa.
2. **Neon:** pakai alamat koneksi langsung, yaitu yang **tanpa** `-pooler`, dengan `sslmode=verify-full`. Simpan di Vercel sebagai `DATABASE_URL`.
3. **Kunci:** jalankan perintah di bawah, lalu masukkan `MASTER_KEYS` dan `INDEX_KEY` di Vercel, Settings, Environment Variables. Pilih Production dan Sensitive. Simpan salinannya di pengelola kata sandi, terpisah dari database. **Kalau kunci ini hilang, isi kredensial tidak bisa dibuka lagi.**

   ```powershell
   npm --prefix server run admin -- keys:generate
   ```

4. Isi variabel lain sesuai [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md), lalu pasang `main`. Migrasi berjalan sendiri saat server menyala.
5. Ikuti [PUBLIC_BETA_CHECKLIST.md](PUBLIC_BETA_CHECKLIST.md).

## Membuka pendaftaran

1. Buat akun Brevo, verifikasi alamat pengirim, lalu buat API key.
2. Di Vercel, isi `BREVO_API_KEY` **dan** `MAIL_FROM` bersamaan, lalu pasang ulang. Kalau `MAIL_FROM` tertinggal, server menolak menyala dan situsnya mati.
3. Di Brevo, matikan pemblokiran IP tak dikenal untuk API key, karena alamat IP Vercel berubah-ubah.
4. Daftar dengan akunmu sendiri dan pastikan surelnya sampai.

**Menjadi pengelola.** Jalankan dari komputermu dengan `DATABASE_URL`, `MASTER_KEYS`, `INDEX_KEY`, dan `APP_ORIGIN` yang sama:

```powershell
npm --prefix server run admin -- platform:grant surelmu@contoh.id
```

**Mencocokkan `TRUST_PROXY`.** Masuk sebagai pengelola, lalu buka `/api/admin/network`. Nilai `seen` harus alamat internetmu sendiri. Nilai yang salah membuat semua orang berbagi batas laju.

Jangan memasang layanan yang terus membangunkan server. Jatah Neon dan Vercel bisa habis sebelum akhir bulan.

## Kembali ke versi lama

Pilih deployment sebelumnya di Vercel, lalu Instant Rollback. Migrasi hanya berjalan maju: versi sebelum `004` tidak mengisi simpul log, jadi jangan dipakai untuk menerbitkan setelah migrasi itu berjalan.

## Di server sendiri

`docker compose up -d --build` di belakang proxy HTTPS. Uji lengkapnya: `bash server/ops/uji-docker.sh`.

## Gambar pratinjau di media sosial

GitHub tidak menyediakan cara otomatis. Buka Settings di repository, bagian Social preview, lalu unggah `docs/gambar/pratinjau-sosial.png` (1280 × 640).
