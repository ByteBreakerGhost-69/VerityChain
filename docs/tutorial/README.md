# Bahan video tutorial VerityChain

Satu video utuh: dari repository GitHub, menjalankan project di Ubuntu WSL, memakai aplikasinya, sampai semua pengujian selesai.

**Status: bahan siap, video belum direkam.** Perekaman dilakukan manual dengan perekam layar Windows.

| Berkas | Isi |
|---|---|
| [VIDEO_SCENE_LIST.md](VIDEO_SCENE_LIST.md) | Urutan adegan, perintah, screenshot, dan hal yang harus disembunyikan |
| [VIDEO_NARRATION.md](VIDEO_NARRATION.md) | Naskah yang dibacakan, per adegan |
| [VIDEO_CHAPTERS.md](VIDEO_CHAPTERS.md) | Judul bab dan timestamp |
| [TEST_REPORT.md](TEST_REPORT.md) | Hasil pengujian yang sebenarnya |

## Sebelum merekam

1. Pastikan commit terbaru sudah ada di GitHub. Folder `e2e/` harus terlihat di halaman repository, karena video dimulai dari clone.
2. Matikan server lama. Perintah ini harus tidak menampilkan apa pun. Kalau ada hasil, tutup terminal yang menjalankannya dengan Ctrl+C.

   ```bash
   ss -ltn | grep -E ':(5173|8787|8899|18545|18546|18555)'
   ```

3. Pastikan `~/belajar/VerityChain` belum ada, supaya proses clone bisa diperlihatkan.
4. Unduh browser uji lebih dulu jika internet lambat. Langkahnya tetap ditunjukkan di video, hanya jadi lebih cepat.
5. Matikan notifikasi Windows (Jangan Ganggu), sembunyikan bookmark, dan perbesar huruf terminal sampai terbaca di HP (Ctrl dan tombol tambah).
6. Di GitHub, pakai jendela InPrivate tanpa login supaya akun dan notifikasimu tidak tampil. Repository ini publik.

## Merekam

Pakai **Snipping Tool** (Win+Shift+R), pilih seluruh layar, dan nyalakan mikrofon. Hasilnya MP4 dan rekamannya bisa dijeda. Xbox Game Bar kurang cocok karena merekam satu aplikasi, sedangkan tutorial ini berpindah antara browser dan terminal.

- Rekam per bab, lalu gabungkan di Clipchamp. Salah ucap cukup mengulang satu bab.
- Ketik perintah langsung, jangan hanya menempel.
- Kalau muncul error, biarkan terlihat dan jelaskan. Jangan dipotong.
- Saat menunggu instalasi yang lama, bagian tunggunya boleh dipercepat asalkan awal dan hasil akhirnya terlihat dan ada tulisan "dipercepat".
- Setelah selesai, catat waktu sebenarnya di `VIDEO_CHAPTERS.md`, lalu buat subtitle otomatis di Clipchamp dan periksa ejaannya dengan naskah.

## Jangan sampai terekam

| Yang dilarang | Kapan bisa muncul |
|---|---|
| Token konfirmasi | Saat membuka berkas di `server/data/surel/` dan di kolom alamat. **Jeda rekaman**, lihat adegan 12 |
| Isi `.env` | Jangan membuka `server/.env` atau `server/data/` di layar. Clone baru tidak punya `.env` |
| Private key | Jangan menjalankan `npm run node` di `contracts/`: Hardhat mencetak kunci akun uji. Semua uji di video tidak mencetak kunci |
| Seed phrase dan MetaMask | Jangan membuka MetaMask. Video ini tidak membutuhkannya |
| Password | Kolom password sudah tertutup titik. Pakai password contoh, bukan password aslimu |
| Nama berkas pribadi | Jangan menjalankan `ls` di folder home |

Periksa ulang video dari awal sampai akhir sebelum diunggah.

## Kalau ada kendala

| Gejala | Penyebab dan solusi |
|---|---|
| `Port 5173 is already in use` | Server lama masih hidup. Hentikan dengan Ctrl+C di terminalnya |
| Browser menampilkan versi lama | Ada server kedua di Windows atau salinan lain. Hanya satu yang boleh menyala |
| `Belum dibangun. Jalankan dulu: ...` | Jalankan perintah build yang disebut di pesan itu |
| Browser uji tidak mau terbuka di Ubuntu | Jalankan `npx playwright install-deps chromium` dari folder `e2e`, di luar rekaman karena meminta password Ubuntu |
| `database sedang dipakai` saat memberi akses pengelola | Server backend masih menyala. Hentikan dulu. Ini pengaman, bukan kerusakan |
