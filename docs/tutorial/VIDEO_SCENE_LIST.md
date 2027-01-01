# Daftar adegan

Tabel ini mengikuti [video bahasa Indonesia](VIDEO_CHAPTERS.md). Langkah rinci di bawahnya ditulis untuk kamu yang ingin mengikutinya dengan tangan.

Tiga terminal Ubuntu dipakai: **T1** backend, **T2** frontend, **T3** perintah lain. Di video tiap peran memakai jendela browsernya sendiri. Kalau mengikuti dengan tangan, cukup dua jendela Edge: **biasa** untuk Admin Lembaga, **InPrivate** untuk Pengelola lalu Nara. Semua perintah dijalankan dari `~/belajar/VerityChain` kecuali disebut lain.

| No | Waktu | Yang tampil | Perintah atau tindakan | Screenshot |
|---|---|---|---|---|
| 1 | 00:00 | Judul, lalu kartu pembuka | Ucapkan pembuka | `S01-judul` |
| 2 | 00:39 | GitHub: halaman repository | Buka `github.com/ByteBreakerGhost-69/VerityChain`, gulir ke README | `S02-repository` |
| 3 | 01:07 | GitHub: daftar folder, menu branch, halaman Commits | Klik menu `main`, lalu **Commits**, buka satu commit | `S03-struktur`, `S03-commit` |
| 4 | 02:03 | GitHub: tombol **Code** | Pilih **HTTPS**, salin alamatnya | `S04-alamat-clone` |
| 5 | 02:12 | Terminal | `wsl ~`, `PS1='\w$ '`, `cat /etc/os-release` | `S05-ubuntu` |
| 6 | 02:46 | T3 | `mkdir -p ~/belajar && cd ~/belajar`, `git clone --filter=blob:none ...`, `cd VerityChain`, `pwd`, `ls`, `git status`, `git branch -a`, `git --no-pager log --oneline -5` | `S06-clone`, `S06-git-status` |
| 7 | 03:49 | T3 | `node --version`, `npm --version`, `head -n 20 server/package.json` | `S07-versi` |
| 8 | 04:21 | T3 | `npm --prefix server ci`, `npm --prefix web ci`, `npm --prefix contracts ci`, `npm --prefix e2e ci` | `S08-dependency` |
| 9 | 05:25 | T1, lalu T3 | `npm --prefix server run dev`. Di T3: `curl http://localhost:8787/readyz` | `S09-backend` |
| 10 | 06:03 | T2 | `npm --prefix web run dev` | `S10-frontend` |
| 11 | 06:16 | Browser: `http://localhost:5173` | Gulir beranda, ganti **Biasa** ke **Pixel**, ganti tema, ganti bahasa | `S11-biasa`, `S11-pixel` |
| 12 | 06:59 | Form daftar, surel di T3, halaman konfirmasi | Daftar sebagai admin, baca surel dengan token ditutup, aktifkan akun | `S12-daftar`, `S12-aktif` |
| 13 | 08:04 | Organisasi baru | Ajukan "Lembaga Uji Bahari" | `S13-ditinjau` |
| 14 | 08:26 | Form daftar, lalu T1 dan T3 | Aktifkan akun pengelola, lalu `npm --prefix server run admin -- platform:grant pengelola@contoh.id` | `S14-ditolak`, `S14-berhasil` |
| 15 | 09:19 | Ruang Pengelolaan platform | Setujui lembaga, lihat bagian Blockchain | `S15-disetujui` |
| 16 | 09:53 | Templat dan Terbitkan | Buat templat, lalu terbitkan untuk Nara | `S16-templat`, `S16-terbit` |
| 17 | 10:38 | Dompet Nara | Aktifkan akun Nara, lalu bagikan sebagian | `S17-dompet`, `S17-bagikan` |
| 18 | 11:18 | Verifikasi | Periksa bukti, kode asal, lalu tarik akses | `S18-cocok`, `S18-tidak-ditemukan` |
| 19 | 11:51 | Ringkasan, Jejak audit | Cabut, periksa lagi, lihat catatannya | `S19-dicabut`, `S19-audit` |
| 20 | 12:36 | T3 | `npm --prefix server run check`, `npm --prefix server test` | `S20-backend-30` |
| 21 | 13:24 | T3 | `npm --prefix web run build` | `S21-build` |
| 22 | 13:45 | T3 | `npm --prefix contracts run build`, `npm --prefix contracts test` | `S22-kontrak-12` |
| 23 | 14:27 | T3 | `npm --prefix server run test:chain` | `S23-rantai-12` |
| 24 | 15:09 | T3, lalu gambar hasil uji | `npm --prefix e2e run browser`, `npm --prefix e2e test` | `S24-berjalan`, `S24-hasil-28` |
| 25 | 16:14 | `TEST_REPORT.md` di GitHub | Gulir hasil, temuan, dan bagian yang belum diuji | `S25-laporan` |

## Langkah rinci adegan aplikasi

Data contoh: `admin@contoh.id`, `pengelola@contoh.id`, `nara@contoh.id`. Semuanya fiktif dan hanya ada di komputermu. Siapkan satu password contoh minimal 10 karakter, jangan password aslimu.

### Adegan 12: akun admin

1. Edge biasa: **Masuk**, lalu **Daftar**. Isi nama "Admin Lembaga", surel, dan password. Klik **Buat akun** sampai muncul pesan "Periksa kotak masuk".
2. Di T3 buka surel terbaru. Isinya tautan rahasia sekali pakai. Di video tokennya ditutup; di komputermu sendiri kamu perlu melihatnya, jadi jangan lakukan ini sambil berbagi layar:

   ```bash
   cat "$(ls -t server/data/surel/*.txt | head -1)"
   ```

3. Buka tautannya, masukkan password, klik **Aktifkan akun**. Dompetnya masih kosong.

### Adegan 13: mengajukan organisasi

Edge biasa: buka **Saya ingin menerbitkan**, isi nama resmi "Lembaga Uji Bahari", klik **Ajukan**. Tampil "Sedang ditinjau".

### Adegan 14: akun pengelola

1. Edge InPrivate: daftarkan dan aktifkan "Pengelola Situs" (`pengelola@contoh.id`) dengan cara yang sama.
2. T3: jalankan perintah di bawah saat backend masih menyala. Perintah ini memang ditolak, karena database sedang dipakai server.

   ```bash
   npm --prefix server run admin -- platform:grant pengelola@contoh.id
   ```

3. T1: Ctrl+C. T3: ulangi perintah tadi sampai muncul "Berhasil.". T1: `npm --prefix server run dev`.

### Adegan 15: menyetujui organisasi

1. Edge InPrivate: muat ulang, pilih ruang **Pengelolaan platform**, klik **Setujui**, isi alasan, kirim. Tampil "Terverifikasi".
2. Gulir ke bagian **Blockchain**. Tulisannya "Belum dihubungkan", dan itu benar untuk mode ini.

### Adegan 16: templat dan penerbitan

1. Edge biasa: muat ulang, buka **Templat**. Nama "Sertifikat Keahlian", masa berlaku 24 bulan. Tambah klaim "Bidang keahlian", lalu "Skor ujian" dengan **Sensitif** menyala. **Simpan templat**.
2. Buka **Terbitkan**, pilih templat, **Lanjut isi klaim**. Klik **Lanjut tinjau** saat masih kosong untuk memperlihatkan pesan kesalahan.
3. Isi surel `nara@contoh.id`, nama "Nara Wibisana", bidang "Navigasi pantai", skor "91". **Lanjut tinjau**, lalu **Tanda tangani dan kirim**.

### Adegan 17: dompet dan berbagi

1. Edge InPrivate: keluar dari akun Pengelola, lalu daftarkan dan aktifkan "Nara Wibisana" (`nara@contoh.id`). Kredensial sudah ada di Dompet.
2. Buka kredensialnya, tunjukkan **Riwayat**, lalu **Bagikan bukti**. Penerima "Pelabuhan Uji". Biarkan nama dan skor tertutup. **Setujui dan bagikan**.

### Adegan 18: verifikasi

1. Klik **Lihat sebagai pemeriksa**. Hasilnya "Bukti cocok dan masih berlaku"; bidang terlihat, nama dan skor tidak.
2. Periksa kode asal `PR-AAAA-BBBB-CCCC`. Hasilnya "Kode tidak ditemukan".
3. Kembali ke Dompet, klik **Tarik akses**. Kode yang sempat terlihat di video menjadi tidak berlaku.

### Adegan 19: pencabutan dan audit

1. Edge biasa: **Ringkasan**, klik **Cabut**, isi alasan. Kalau diminta password lagi, itu pengaman untuk tindakan besar.
2. Edge InPrivate: periksa kode `VC-...`. Hasilnya "Dicabut oleh penerbit".
3. Edge biasa: **Jejak audit**.
4. T1 dan T2: Ctrl+C sebelum masuk ke bagian pengujian.

## Gambar

Kolom Screenshot berisi nama yang disarankan kalau kamu ingin mengambil gambar sendiri. Uji browser juga menyimpan sembilan gambar otomatis di `e2e/hasil/`; folder itu tidak ikut Git.
