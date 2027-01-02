# Sumber tur produk

Butuh Node.js 24, Microsoft Edge, Python 3, FFmpeg, dan hasil `npm --prefix web run build`.

1. Salin `hantu-bening.png` (ghost dengan latar tembus pandang), `hantu-kecil.png` (tinggi 96 piksel), dan `onest.woff2` ke folder ini. Ketiganya tidak disertakan.
2. `node panggung.mjs` menyalakan server sementara berisi data contoh di port 8898. Biarkan terbuka.
3. Di terminal lain, `COBA=1 node rekam.mjs` mencoba alurnya tanpa merekam. Nyalakan ulang langkah 2, lalu `node rekam.mjs` merekam sekitar 9 menit.
4. `python susun.py` menghasilkan `master.mp4` dan `tur.srt`.

`info.json` berisi cookie sesi akun contoh. Jangan dibagikan, dan hapus setelah selesai.
