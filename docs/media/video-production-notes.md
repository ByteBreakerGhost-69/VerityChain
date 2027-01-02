# Catatan produksi: tur produk VerityChain

[Video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4) · [Naskah](video-script-id.md) · [Teks SRT](veritychain-product-walkthrough.srt) · [Gambar sampul](veritychain-product-walkthrough-thumbnail.png)

| | |
|---|---|
| Lama | 3 menit 26 detik |
| Gambar | 1920 × 1080, 30 gambar per detik, H.264, 14 MB |
| Bahasa | Indonesia, teks di layar |
| Audio | Tidak ada, sesuai pilihan pemilik project. Tidak ada musik berhak cipta |
| Direkam | 2 Januari 2027, dari branch `feat/veritychain-experience-redesign` |

## Kenapa dibuat baru

Tutorial lama (13 sampai 15 menit) berisi cara memasang dan menguji project lewat terminal, dan direkam dengan tampilan sebelum 2 Januari 2027. Navigasi, halaman publik, dan cara ganti bahasa di dalamnya sudah berubah. Tutorial itu tetap disimpan untuk orang yang mau menjalankan project sendiri. Video ini untuk orang yang mau mengenal produknya.

## Cara merekam

- Aplikasinya sungguhan: hasil build yang sama, server yang sama, dan database tertanam, dijalankan di komputer lokal. Setiap hasil pemeriksaan datang dari server, bukan rekayasa gambar.
- Browser dikendalikan skrip Playwright. Kursornya digambar supaya klik mudah diikuti.
- Halaman direkam lebih lambat lalu dikembalikan ke kecepatan biasa, supaya gerakannya halus.
- Teks tampil cukup lama untuk dibaca. Kartu pembuka dan penutup dibuat khusus untuk video.
- Ruang penerbit dan dompet direkam dengan akun contoh di server lokal. Di beta publik, pendaftaran akun masih ditutup, dan itu disebutkan di video.

## Keamanan rekaman

Semua orang, lembaga, dan kredensial adalah contoh, dibuat di database sementara. Tidak ada data produksi, kata sandi, token, kunci, isi `.env`, atau alamat database yang terlihat. Yang tampil hanya kontak resmi yang memang publik.

## Aset

| Aset | Asal |
|---|---|
| Ghost | maskot VerityChain, `web/src/pixel/ghost.tsx` |
| Huruf kartu | Onest, sama seperti aplikasinya |
| Huruf teks | Segoe UI, bawaan Windows |
| Musik dan suara | tidak ada |

[Berkas MP4](veritychain-product-walkthrough.mp4) ada di folder ini, bersama teks dan sampulnya. Salinan yang sama persis juga ada di branch `video-tur` (commit `708d610fa7ce`), yang riwayatnya sengaja terpisah dari `main`. Skrip perekamnya ada di [sumber-tur](sumber-tur/).

Tautan putarnya lewat jsDelivr, menunjuk ke berkas yang sama di commit `c557019`. Halaman berkas di GitHub tidak memutar video sebesar ini dan hanya menawarkan unduhan.

Setelah direkam, tampilan Beranda, hasil pemeriksaan, dompet, dan ruang penerbit diperbarui lagi. Alur dan langkahnya sama.
