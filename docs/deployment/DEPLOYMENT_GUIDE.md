# Panduan pemasangan beta publik

**Status: baru disiapkan, belum terpasang.** Yang dibutuhkan hanya akun milikmu sendiri.

Dokumentasi resmi diperiksa 2 Januari 2027.

| Bagian | Pilihan | Batas paket gratis |
|---|---|---|
| Antarmuka dan backend | [Render](https://render.com/docs/free) | 512 MB, tidur setelah 15 menit sepi, bangun sekitar 1 menit, 750 jam per bulan, port SMTP ditutup, berkas lokal hilang |
| PostgreSQL | [Neon](https://neon.com/docs/introduction/plans) | 1 GB, 100 CU-jam per bulan, tidur setelah 5 menit, pemulihan 6 jam ke belakang |
| Surel | [Brevo](https://developers.brevo.com/reference/send-transac-email) | 300 surel per hari, alamat pengirim harus diverifikasi |
| Blockchain | dikosongkan | menunggu ETH uji |

Render sendiri menyebut paket gratisnya bukan untuk produksi. Layanan ini cocok untuk beta kecil, tanpa janji selalu menyala. Dokumentasinya tidak menjelaskan apakah kartu diminta saat mendaftar. **Kalau diminta kartu atau paket berbayar, berhenti dulu.**

**Kenapa antarmuka tidak dipisah ke Cloudflare Pages?** Server sudah menyajikan antarmukanya. Dengan satu alamat, cookie sesi bisa dikunci ke situs itu dan tidak perlu CORS. Memisahkannya justru melemahkan keduanya.

## Langkah

1. **Tentukan alamat akhir**, misalnya `https://veritychain.onrender.com`. Alamat ini ikut ditandatangani di setiap kredensial. Menggantinya setelah ada yang terbit membuat kredensial lama gagal diperiksa.
2. **Neon:** buat project di Singapore. Salin alamat koneksi langsung, yaitu yang **tanpa** `-pooler`, dengan `sslmode=require`.
3. **Brevo:** verifikasi alamat pengirim, lalu buat API key.
4. **Kunci:** jalankan perintah di bawah. Simpan hasilnya di pengelola kata sandi, terpisah dari database.

   ```powershell
   npm --prefix server run admin -- keys:generate
   ```

5. **Render:** New, Blueprint, pilih repository ini. `render.yaml` sudah memakai `plan: free`. Isi variabel yang diminta, lihat [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md).
6. Migrasi berjalan sendiri saat server menyala.
7. Ikuti [PUBLIC_BETA_CHECKLIST.md](PUBLIC_BETA_CHECKLIST.md).

**Menjadi pengelola.** Render gratis tidak punya terminal. Jalankan dari komputermu dengan `DATABASE_URL`, `MASTER_KEYS`, `INDEX_KEY`, dan `APP_ORIGIN` yang sama:

```powershell
npm --prefix server run admin -- platform:grant surelmu@contoh.id
```

**Mencocokkan `TRUST_PROXY`.** Masuk sebagai pengelola, lalu buka `/api/admin/network`. Nilai `seen` harus alamat internetmu sendiri. Kalau bukan, naikkan `TRUST_PROXY` satu per satu. Nilai yang salah membuat semua orang berbagi batas laju.

Jangan memasang layanan yang terus membangunkan server. Jatah Neon bisa habis sebelum akhir bulan.

## Kembali ke versi lama

Pilih deploy sebelumnya di Render. Migrasi hanya berjalan maju: versi sebelum `004` tidak mengisi simpul log, jadi jangan dipakai untuk menerbitkan setelah migrasi itu berjalan.

## Di server sendiri

`docker compose up -d --build` di belakang proxy HTTPS. Uji lengkapnya: `bash server/ops/uji-docker.sh`.
