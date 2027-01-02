# Cadangan dan pemulihan

| Yang dicadangkan | Cara | Seberapa sering |
|---|---|---|
| Database | `server/ops/cadangan.ts`, terenkripsi AES-256-GCM | tiap hari, dan sebelum memperbarui versi |
| `MASTER_KEYS`, `INDEX_KEY`, `BACKUP_KEY` | pengelola kata sandi, di dua tempat | setiap kali berubah |

**Tanpa `MASTER_KEYS`, cadangan database tidak bisa dibaca siapa pun, termasuk kamu.** Jangan menyimpannya bersama berkas cadangan.

Vercel tidak punya penyimpanan tetap, dan berkas cadangan sebaiknya tidak ditaruh di repository publik walau terenkripsi. Jadi jadwalnya berjalan di komputermu sendiri.

## Otomatis tiap hari, di Windows

`server/ops/cadangan-harian.ps1`. Sekali saja:

1. Di Neon, buka project, tekan **Connect**, pilih database `veritychain`, tekan **Show password**, lalu salin connection string-nya.
2. Jalankan:

   ```powershell
   pwsh -File server\ops\cadangan-harian.ps1 -Pasang
   ```

Alamat itu dibaca dari papan klip tanpa pernah ditampilkan, disimpan terenkripsi untuk akun Windows itu saja, lalu papan klipnya dikosongkan. Cadangan pertama dibuat saat itu juga, dan berikutnya tiap pukul 20.00. Kalau laptop sedang mati, dijalankan begitu menyala lagi.

| Yang dijaga | Caranya |
|---|---|
| Berkas rusak atau kosong | dibuka dan dihitung tabelnya setiap kali. Yang gagal diberi nama `.rusak` |
| Jaringan belum siap | dicoba tiga kali |
| Gagal tanpa ketahuan | muncul peringatan di layar, dan tercatat di `catatan.txt` |
| Penyimpanan penuh | semua dari 14 hari terakhir, lalu satu per minggu sampai 90 hari. Yang lama baru dihapus setelah yang baru terbukti utuh |

```powershell
pwsh -File server\ops\cadangan-harian.ps1 -Keadaan
```

**Batasnya:** laptop dan cadangannya bisa hilang bersamaan. Salin berkas `.vcb` ke tempat kedua sesekali; isinya terenkripsi. Ikutkan `BACKUP_KEY` di pengelola kata sandi, **bukan** di tempat yang sama. Butuh WSL dengan alat PostgreSQL 18.

## Membuat

Butuh alat PostgreSQL 18 atau minimal sama dengan versi server. Sekali saja, buat kuncinya:

```powershell
node server/ops/cadangan.ts kunci
```

Dengan `BACKUP_KEY` dan `DATABASE_URL` terisi:

```powershell
node server/ops/cadangan.ts buat cadangan-2027-01-02.vcb
```

Memeriksa berkas tanpa database:

```powershell
node server/ops/cadangan.ts periksa cadangan-2027-01-02.vcb
```

## Memulihkan

1. Buat database **baru yang kosong**. Alatnya menolak database yang sudah berisi.
2. Isi `BACKUP_KEY` dan `PULIH_URL`, lalu:

   ```powershell
   node server/ops/cadangan.ts pulihkan cadangan-2027-01-02.vcb
   ```

3. Arahkan `DATABASE_URL` ke database baru, lalu periksa:

   ```powershell
   npm --prefix server run admin -- audit:verify
   ```

4. Kalau blockchain terhubung dan kontraknya lebih maju daripada cadangan, server berhenti mencatat dan memberi peringatan. Jangan menerbitkan sebelum diperiksa.

## Yang sudah diuji

`server/ops/uji-postgres.sh` berjalan di PostgreSQL 18, di komputer lokal dan di CI: mengisi, mencadangkan, memulihkan ke database baru, membandingkan isinya, lalu memeriksa audit dan log. Cadangan yang diubah satu byte ditolak. Cadangan lama dan database berisi tidak bisa tertimpa.

Cadangan pertama database publik dibuat 2 Januari 2027 dari Neon, lalu dipulihkan ke PostgreSQL 18 lokal yang kosong. Ke-25 tabelnya sama persis, `audit:verify` lolos, dan salinan pemulihannya sudah dihapus.

Belum diuji: pemulihan **ke** Neon dan data berukuran besar.

## Sasaran yang realistis

| | Dengan cadangan harian |
|---|---|
| Data yang bisa hilang | sampai 24 jam. Neon bisa mundur 6 jam untuk kesalahan yang cepat ketahuan |
| Waktu pemulihan | belum diukur di hosting |
