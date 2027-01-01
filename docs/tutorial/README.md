# Tutorial VerityChain

[![Cuplikan video tutorial](../gambar/cuplikan.webp)](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4)

**[Putar video tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4)** (16:35, 1080p, bahasa Indonesia dengan subtitle). Isinya dari repository GitHub, menjalankan project di Ubuntu WSL, memakai aplikasinya, sampai semua pengujian selesai.

| Berkas | Isi |
|---|---|
| [veritychain-tutorial-ringan.mp4](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4) | Video ringan, 17 MB, disimpan di luar branch utama supaya clone tetap ringan |
| [veritychain-tutorial.srt](veritychain-tutorial.srt) | Subtitle terpisah |
| [VIDEO_CHAPTERS.md](VIDEO_CHAPTERS.md) | Bab, waktunya, dan bagian yang dipercepat |
| [VIDEO_NARRATION.md](VIDEO_NARRATION.md) | Naskah yang diucapkan |
| [VIDEO_SCENE_LIST.md](VIDEO_SCENE_LIST.md) | Urutan adegan dan langkah untuk mengikutinya sendiri |
| [TEST_REPORT.md](TEST_REPORT.md) | Hasil pengujian |

## Cara video ini dibuat

- Perintah dijalankan sungguhan di Ubuntu WSL, dari clone baru. Terminalnya ditampilkan lewat xterm.js yang tersambung ke bash, bukan rekaman jendela Windows Terminal.
- GitHub dan aplikasinya dibuka di Chromium sungguhan dan dikendalikan skrip. Kursornya digambar supaya klik mudah diikuti.
- Dua langkah tidak diperlihatkan: membuka tautan konfirmasi, karena berisi token, serta pembuatan dua akun contoh lainnya.
- Nama perangkat diganti menjadi `laptop`.
- Suaranya suara komputer: [Piper](https://github.com/OHF-Voice/piper1-gpl), model `id_ID-news_tts-medium`, dilatih dari [dataset INDspeech NEWS TTS](https://github.com/s-sakti/data_indsp_news_tts) berlisensi [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Video ini untuk dokumentasi nonkomersial. Ganti suaranya sebelum dipakai untuk iklan atau keperluan komersial.

## Mengikuti sendiri

Jangan perlihatkan isi `server/data/surel/`, `.env`, atau keluaran `npm run node` di `contracts/` saat berbagi layar: isinya token dan kunci.

## Kalau ada kendala

| Gejala | Penyebab dan solusi |
|---|---|
| `Port 5173 is already in use` | Server lama masih hidup. Hentikan dengan Ctrl+C di terminalnya |
| Browser menampilkan versi lama | Ada server kedua di Windows atau salinan lain. Hanya satu yang boleh menyala |
| `Belum dibangun. Jalankan dulu: ...` | Jalankan perintah build yang disebut di pesan itu |
| Browser uji tidak mau terbuka di Ubuntu | Jalankan `npx playwright install-deps chromium` dari folder `e2e` (meminta password Ubuntu) |
| `database sedang dipakai` saat memberi akses pengelola | Server backend masih menyala. Hentikan dulu. Ini pengaman, bukan kerusakan |
