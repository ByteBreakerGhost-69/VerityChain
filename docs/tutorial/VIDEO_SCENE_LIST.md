# Daftar adegan

Di [video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4), perintah dan halamannya berjalan seperti tabel ini, dengan waktu di [VIDEO_CHAPTERS.md](VIDEO_CHAPTERS.md). Langkah rinci di bawah ditulis untuk kamu yang ingin mengikutinya dengan tangan.

Tiga terminal Ubuntu dipakai: **T1** backend, **T2** frontend, **T3** perintah lain. Dua jendela Edge: **biasa** untuk Admin Lembaga, **InPrivate** untuk Pengelola lalu Nara. Semua perintah dijalankan dari `~/belajar/VerityChain` kecuali disebut lain.

| No | Waktu | Yang tampil | Perintah atau tindakan | Screenshot |
|---|---|---|---|---|
| 1 | 00:00 | Judul, lalu beranda VerityChain | Ucapkan pembuka | `S01-judul` |
| 2 | 00:33 | GitHub: halaman repository | Buka `github.com/ByteBreakerGhost-69/VerityChain`, gulir ke README | `S02-repository` |
| 3 | 00:54 | GitHub: daftar folder, menu branch, halaman Commits | Klik menu `main`, lalu **Commits**, buka satu commit | `S03-struktur`, `S03-commit` |
| 4 | 01:50 | GitHub: tombol **Code** | Pilih **HTTPS**, salin alamatnya | `S04-alamat-clone` |
| 5 | 01:59 | Windows Terminal | `wsl` lalu `PS1='\w$ '` lalu `cat /etc/os-release` | `S05-ubuntu` |
| 6 | 02:29 | T3 | `mkdir -p ~/belajar && cd ~/belajar`, `git clone --filter=blob:none ...`, `cd VerityChain`, `pwd`, `ls`, `git status`, `git branch -a`, `git log --oneline -5` | `S06-clone`, `S06-git-status` |
| 7 | 03:30 | T3 | `node --version`, `npm --version`, `cat server/package.json` | `S07-versi` |
| 8 | 04:06 | T3 | `npm --prefix server ci`, `npm --prefix web ci`, `npm --prefix contracts ci`, `npm --prefix e2e ci` | `S08-dependency` |
| 9 | 05:19 | T1 | `npm --prefix server run dev`. Di T3: `curl http://localhost:8787/readyz` | `S09-backend` |
| 10 | 06:01 | T2 | `npm --prefix web run dev` | `S10-frontend` |
| 11 | 06:14 | Edge biasa: `http://localhost:5173` | Gulir beranda, ganti **Biasa** ke **Pixel**, ganti tema, kembali ke Biasa | `S11-biasa`, `S11-pixel` |
| 12 | 06:54 | Form daftar | Daftar akun Admin. Membuka tautan konfirmasi tidak diperlihatkan | `S12-daftar` |
| 13 | 07:48 | Organisasi dan persetujuan | Lihat langkah adegan 13 | `S13-ditinjau`, `S13-disetujui` |
| 14 | 09:27 | Edge biasa: Templat dan Terbitkan | Lihat langkah adegan 14 | `S14-templat`, `S14-terbit` |
| 15 | 10:28 | Edge InPrivate: dompet Nara | Lihat langkah adegan 15 | `S15-dompet`, `S15-bagikan` |
| 16 | 10:59 | Edge InPrivate: Verifikasi | Lihat langkah adegan 16 | `S16-cocok`, `S16-tidak-ditemukan` |
| 17 | 11:34 | Edge biasa: Ringkasan, Jejak audit | Lihat langkah adegan 17 | `S17-dicabut`, `S17-audit` |
| 18 | 12:22 | T3 | `npm --prefix server run check`, `npm --prefix server test` | `S18-backend-29` |
| 19 | 13:11 | T3 | `npm --prefix web run build` | `S19-build` |
| 20 | 13:33 | T3 | `npm --prefix contracts run build`, `npm --prefix contracts test` | `S20-kontrak-12` |
| 21 | 14:18 | T3 | `npm --prefix server run test:chain` | `S21-rantai-12` |
| 22 | 14:59 | T3, lalu gambar hasil uji | `npm --prefix e2e run browser`, `npm --prefix e2e test` | `S22-berjalan`, `S22-hasil-23` |
| 23 | 16:03 | `TEST_REPORT.md` di GitHub | Gulir tabel ringkasan, temuan, dan bagian belum diuji | `S23-laporan` |

## Langkah rinci adegan aplikasi

Data contoh: `admin@contoh.id`, `pengelola@contoh.id`, `nara@contoh.id`. Semuanya fiktif dan hanya ada di komputermu. Siapkan satu password contoh minimal 10 karakter, jangan password aslimu.

### Adegan 12: akun

1. Edge biasa: **Masuk**, lalu **Daftar**. Isi nama "Admin Lembaga", surel, dan password. Klik **Buat akun** sampai muncul pesan "Periksa kotak masuk".
2. Di T3 buka surel terbaru. Isinya tautan rahasia sekali pakai, jadi langkah ini tidak ada di video:

   ```bash
   cat "server/data/surel/$(ls -t server/data/surel | head -1)"
   ```

   Buka tautannya, masukkan password, klik **Aktifkan akun**.
3. Di Edge InPrivate daftarkan dan aktifkan "Nara Wibisana" (`nara@contoh.id`). Keluar lewat halaman Akun, lalu daftarkan dan aktifkan "Pengelola Situs" (`pengelola@contoh.id`). Biarkan Pengelola tetap masuk.
4. Ketiga akun sekarang aktif dan dompetnya masih kosong.

### Adegan 13: organisasi

1. Edge biasa: buka **Saya ingin menerbitkan**, isi nama resmi "Lembaga Uji Bahari", klik **Ajukan**. Tampil "Sedang ditinjau".
2. T3: jalankan perintah di bawah saat backend masih menyala. Perintah ini memang ditolak; jelaskan sebabnya.

   ```bash
   npm --prefix server run admin -- platform:grant pengelola@contoh.id
   ```

3. T1: Ctrl+C. T3: ulangi perintah tadi sampai muncul "Berhasil.". T1: `npm --prefix server run dev`.
4. Edge InPrivate: muat ulang, pilih ruang **Pengelolaan platform**, klik **Setujui**, isi alasan, kirim. Tampil "Terverifikasi".
5. Gulir ke bagian **Blockchain**. Tulisannya "Belum dihubungkan", dan itu benar untuk mode ini.

### Adegan 14: templat dan penerbitan

1. Edge biasa: muat ulang, buka **Templat**. Nama "Sertifikat Keahlian", masa berlaku 24 bulan. Tambah klaim "Bidang keahlian", lalu "Skor ujian" dengan **Sensitif** menyala. **Simpan templat**.
2. Buka **Terbitkan**, pilih templat, **Lanjut isi klaim**. Klik **Lanjut tinjau** saat masih kosong untuk memperlihatkan pesan kesalahan.
3. Isi surel `nara@contoh.id`, nama "Nara Wibisana", bidang "Navigasi pantai", skor "91". **Lanjut tinjau**, lalu **Tanda tangani dan kirim**.

### Adegan 15: dompet dan berbagi

1. Edge InPrivate: keluar dari akun Pengelola, masuk sebagai Nara. Kredensial sudah ada di Dompet.
2. Buka kredensialnya, tunjukkan **Riwayat**, lalu **Bagikan bukti**. Penerima "Pelabuhan Uji". Biarkan nama dan skor tertutup. **Setujui dan bagikan**.

### Adegan 16: verifikasi

1. Klik **Lihat sebagai pemeriksa**. Hasilnya "Bukti cocok dan masih berlaku"; bidang terlihat, nama dan skor tidak.
2. Periksa kode asal `PR-AAAA-BBBB-CCCC`. Hasilnya "Kode tidak ditemukan".
3. Kembali ke Dompet, klik **Tarik akses**. Kode yang sempat terlihat di video menjadi tidak berlaku.

### Adegan 17: pencabutan dan audit

1. Edge biasa: **Ringkasan**, klik **Cabut**, isi alasan. Kalau diminta password lagi, itu pengaman untuk tindakan besar.
2. Edge InPrivate: periksa kode `VC-...`. Hasilnya "Dicabut oleh penerbit".
3. Edge biasa: **Jejak audit**.
4. T1 dan T2: Ctrl+C sebelum masuk ke bagian pengujian.

## Gambar

Kolom Screenshot berisi nama yang disarankan kalau kamu ingin mengambil gambar sendiri. Uji browser juga menyimpan sembilan gambar otomatis di `e2e/hasil/`; folder itu tidak ikut Git.
