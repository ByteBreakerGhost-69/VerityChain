# Cadangan dan pemulihan

| Yang dicadangkan | Cara | Seberapa sering |
|---|---|---|
| Database | `server/ops/cadangan.ts`, terenkripsi AES-256-GCM | tiap hari, dan sebelum memperbarui versi |
| `MASTER_KEYS`, `INDEX_KEY`, `BACKUP_KEY` | pengelola kata sandi, di dua tempat | setiap kali berubah |

**Tanpa `MASTER_KEYS`, cadangan database tidak bisa dibaca siapa pun, termasuk kamu.** Jangan menyimpannya bersama berkas cadangan.

Belum ada jadwal otomatis. Vercel tidak punya penyimpanan tetap, dan berkas cadangan sebaiknya tidak ditaruh di repository publik walau terenkripsi. Jadwalkan dari komputermu sendiri.

## Membuat

Butuh alat PostgreSQL 18 atau minimal sama dengan versi server. Sekali saja, buat kuncinya:

```powershell
node server/ops/cadangan.ts kunci
```

Dengan `BACKUP_KEY` dan `DATABASE_URL` terisi:

```powershell
node server/ops/cadangan.ts buat cadangan-2027-01-02.vcb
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
