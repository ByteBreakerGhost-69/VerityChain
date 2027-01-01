<p align="center"><img src="docs/gambar/beranda.png" alt="Beranda VerityChain: Buktikan yang perlu saja" width="100%"></p>

# VerityChain

**Kredensial digital yang bisa diperiksa siapa pun, tanpa membuka data yang tidak diminta.**

Lembaga menerbitkan sertifikat yang ditandatangani. Pemiliknya memilih bagian mana yang diperlihatkan. Pemeriksa langsung tahu apakah sertifikat itu asli dan masih berlaku.

[Video](#video-tutorial) · [Cara menjalankan](#menjalankan-di-laptop) · [Fitur](#fitur) · [Pengujian](#pengujian) · [Status](#status-project) · [Dokumentasi](#dokumentasi)

## Video tutorial

<p align="center"><a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4"><img src="docs/gambar/cuplikan.webp" alt="Cuplikan video tutorial VerityChain. Klik untuk membuka video" width="100%"></a></p>

**[Tonton tutorial lengkap (16 menit)](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4)**: dari GitHub, memasang, menjalankan, mencoba fiturnya, sampai semua pengujian selesai. Berbahasa Indonesia dengan subtitle. Lihat juga [daftar bab](docs/tutorial/VIDEO_CHAPTERS.md) atau [unduh kualitas penuh](docs/tutorial/veritychain-tutorial.mp4) (41 MB).

## Fitur

| Untuk | Yang bisa dilakukan |
|---|---|
| **Penerbit** | Menyusun templat, menerbitkan, menangguhkan, dan mencabut kredensial. Mengelola anggota, kunci, dan jejak audit |
| **Pemegang** | Menyimpan kredensial di dompet, membagikan sebagian isinya lewat kode atau QR, dan menarik akses kapan saja |
| **Pemeriksa** | Memeriksa kode tanpa akun. Hasilnya menjelaskan apa yang terbukti dan apa yang tidak |
| **Pengelola** | Meninjau dan membekukan penerbit tanpa bisa melihat isi kredensial |

Tampilannya punya dua gaya, **Biasa** dan **Pixel**, dengan tema terang dan gelap.

| Menerbitkan | Memeriksa |
|---|---|
| ![Kredensial selesai diterbitkan](docs/gambar/terbit.png) | ![Hasil pemeriksaan: bukti cocok dan masih berlaku](docs/gambar/verifikasi.png) |

<p align="center"><img src="docs/gambar/hp.png" alt="Dompet, berbagi bukti, dan riwayat blockchain di ukuran HP" width="85%"></p>

## Cara kerja

```mermaid
flowchart LR
  A[Penerbit] -->|tanda tangan| B[Kredensial]
  B --> C[Dompet pemegang]
  C -->|sebagian isi| D[Pemeriksa]
  B -->|sidik saja| E[Log terbuka]
  E -->|Merkle root| F[Smart contract]
  D -->|periksa| E
```

Nama dan nilai tidak pernah masuk ke blockchain. Yang dicatat hanya ukuran log dan ringkasannya (Merkle root).

| Folder | Isi | Teknologi |
|---|---|---|
| `web/` | Antarmuka | React 19, TypeScript, Vite |
| `server/` | API, aturan, dan penyimpanan | Node.js 24, Hono, PostgreSQL |
| `contracts/` | Smart contract `VerityAnchor` | Solidity 0.8.28, Hardhat 3 |
| `e2e/` | Uji seluruh alur lewat browser | Playwright |

## Menjalankan di laptop

Butuh [Node.js](https://nodejs.org) 24 atau lebih baru dan Git. Database dibuat otomatis untuk pengembangan.

```bash
git clone https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

Jalankan di dua terminal:

```bash
npm --prefix server run dev   # backend, port 8787
```

```bash
npm --prefix web run dev      # frontend, port 5173
```

Buka http://localhost:5173.

**Konfirmasi akun.** Di pengembangan, surel tidak dikirim ke internet tetapi ditulis ke `server/data/surel/`. Buka berkas terbaru untuk mendapat tautannya.

**Menjadi pengelola.** Daftar dan konfirmasi akun, hentikan server backend, lalu:

```bash
npm --prefix server run admin -- platform:grant surelmu@contoh.id
```

Pengelola tidak bisa menyetujui organisasi yang ia ajukan sendiri, jadi pakai dua akun untuk mencoba alur penuh.

## Pengujian

Semua uji berjalan di komputermu, tanpa transaksi publik dan tanpa dana sungguhan.

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| Uji | Perintah | Hasil terakhir |
|---|---|---|
| Backend | `npm --prefix server test` | 29 dari 29 |
| Smart contract | `npm --prefix contracts test` | 12 dari 12 |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | 12 dari 12 |
| Seluruh alur lewat browser | `npm --prefix e2e test` | 23 dari 23 |

Rincian, kesalahan yang ditemukan, dan yang belum diuji ada di [laporan pengujian](docs/tutorial/TEST_REPORT.md).

## Status project

| Bagian | Status |
|---|---|
| Antarmuka dan backend | Berjalan dan teruji di komputer lokal |
| Blockchain | Teruji di Hardhat lokal. **Belum terpasang di jaringan publik** |
| Templat ijazah dan transkrip nilai | Belum dibuat |
| Audit keamanan independen dan tinjauan hukum | Belum dilakukan, wajib sebelum dipakai umum |

## Produksi

1. Buat kunci: `npm --prefix server run admin -- keys:generate`, simpan di pengelola rahasia, dan cadangkan terpisah dari database.
2. Salin `server/.env.example` ke `server/.env` lalu isi. Server menolak menyala jika ada yang kurang.
3. Letakkan di belakang proxy HTTPS, lalu isi `TRUST_PROXY=1`.
4. `docker compose up -d --build`
5. Jadwalkan pencadangan dan `npm run admin -- audit:verify`.

## Dokumentasi

- [Rancangan backend dan ancaman](docs/BACKEND.md)
- [Blockchain dan pemasangan kontrak](docs/BLOCKCHAIN.md)
- [Panduan tutorial](docs/tutorial/README.md)
- [Laporan pengujian](docs/tutorial/TEST_REPORT.md)
