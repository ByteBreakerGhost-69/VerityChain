# Tutorial VerityChain

**Baru ingin kenal produknya?** [Tonton tur produk, 3:26](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4), lalu baca [catatan produksinya](../media/video-production-notes.md).

Halaman ini untuk kamu yang ingin menjalankan project-nya sendiri.

Dari repository GitHub, menjalankan project di Ubuntu WSL, memakai aplikasinya, sampai semua pengujian selesai. Ada tiga video dengan isi yang sama.

| Bahasa | Video | Teks |
|---|---|---|
| Bahasa Indonesia | [Putar, 15:01](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) | [SRT](veritychain-tutorial-id.srt) |
| English | [Play, 15:00](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4) | [SRT](veritychain-tutorial-en.srt) |
| 简体中文 | [播放，13:39](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4) | [SRT](veritychain-tutorial-zh.srt) |

Videonya tanpa audio. Semua penjelasan tertulis di bawah layar, dan hantunya melompat kecil setiap kali teksnya berganti.

Berkas lain: [bab video](VIDEO_CHAPTERS.md), [daftar adegan dan langkah](VIDEO_SCENE_LIST.md), [laporan uji](TEST_REPORT.md). Videonya disimpan di branch terpisah (`video-id`, `video-en`, `video-zh`) supaya clone tetap ringan.

## Cara video ini dibuat

- Perintah dijalankan sungguhan di Ubuntu WSL, dari clone baru. Terminalnya ditampilkan lewat xterm.js yang tersambung ke bash, bukan rekaman jendela Windows Terminal.
- GitHub dan aplikasinya dibuka di Chromium sungguhan dan dikendalikan skrip. Kursornya digambar supaya klik mudah diikuti.
- Gerakan di browser direkam lebih lambat lalu dikembalikan ke kecepatan biasa, supaya hasilnya halus.
- Saat gambarnya diam, lamanya disesuaikan dengan waktu membaca teks. Gerakan dan hasil perintah tidak ada yang dibuang.
- Token di surel konfirmasi ditutup. Halaman konfirmasinya dibuka dengan token asli, tetapi alamat lengkapnya tidak ditampilkan.
- Nama perangkat diganti menjadi `laptop`. Semua akun di video adalah contoh.

## Setelah video direkam

Tampilannya sudah berubah: bilah atas, menu bahasa, dan halaman publik dirancang ulang. Menu **Biasa** dan **Pixel** sekarang ada di tombol Tampilan.

Videonya merekam versi 2 Januari 2027 pagi. Sejak itu jumlah ujinya bertambah (59 backend, 15 kontrak, 48 browser), dan `npm ci` di `contracts` tidak lagi melaporkan kerentanan. Urutan langkah dan perintahnya tetap sama.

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
