<img src="docs/gambar/logo.png" alt="" width="56" align="left">

# VerityChain

**Bahasa Indonesia** · [English](README.en.md) · [简体中文](README.zh-CN.md)

**Kredensial digital yang bisa diperiksa siapa pun, tanpa membuka data yang tidak diminta.**

<table>
<tr>
<td width="330" valign="top">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4"><img src="docs/gambar/cuplikan.webp" alt="Cuplikan video tutorial. Klik untuk memutar" width="320"></a>
</td>
<td valign="top">

**[Tonton video tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4)**

Dari GitHub sampai semua pengujian selesai, langkah demi langkah. Berbahasa Indonesia dengan subtitle.

[Daftar bab](docs/tutorial/VIDEO_CHAPTERS.md) · [Naskah](docs/tutorial/VIDEO_NARRATION.md)

</td>
</tr>
</table>

Lembaga menerbitkan sertifikat yang ditandatangani. Pemiliknya memilih bagian mana yang diperlihatkan. Pemeriksa langsung tahu apakah sertifikat itu asli dan masih berlaku.

[Fitur](#fitur) · [Cara kerja](#cara-kerja) · [Menjalankan](#menjalankan-di-laptop) · [Pengujian](#pengujian) · [Status](#status-project) · [Dokumentasi](#dokumentasi)

## Fitur

| Untuk | Yang bisa dilakukan |
|---|---|
| **Penerbit** | Menyusun templat, menerbitkan, menangguhkan, dan mencabut kredensial. Mengelola anggota, kunci, dan jejak audit |
| **Pemegang** | Menyimpan kredensial di dompet, membagikan sebagian isinya lewat kode atau QR, dan menarik akses kapan saja |
| **Pemeriksa** | Memeriksa kode tanpa akun. Hasilnya menjelaskan apa yang terbukti dan apa yang tidak |
| **Pengelola** | Meninjau dan membekukan penerbit tanpa bisa melihat isi kredensial |

Aplikasinya tersedia dalam bahasa Indonesia, Inggris, dan Mandarin, dengan dua gaya (**Biasa** dan **Pixel**) serta tema terang dan gelap.

<table>
<tr>
<td align="center"><a href="docs/gambar/beranda.png"><img src="docs/gambar/beranda.png" width="200" alt="Beranda"></a><br><sub>Beranda</sub></td>
<td align="center"><a href="docs/gambar/terbit.png"><img src="docs/gambar/terbit.png" width="200" alt="Kredensial selesai diterbitkan"></a><br><sub>Menerbitkan</sub></td>
<td align="center"><a href="docs/gambar/verifikasi.png"><img src="docs/gambar/verifikasi.png" width="200" alt="Hasil pemeriksaan: cocok dan masih berlaku"></a><br><sub>Memeriksa</sub></td>
<td align="center"><a href="docs/gambar/hp.png"><img src="docs/gambar/hp.png" width="177" alt="Dompet, berbagi bukti, dan riwayat di ukuran HP"></a><br><sub>Di HP</sub></td>
</tr>
</table>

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
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

`--filter=blob:none` membuat unduhan ringan: berkas dari versi lama baru diambil saat dibutuhkan.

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
| Backend | `npm --prefix server test` | 30 dari 30 |
| Smart contract | `npm --prefix contracts test` | 12 dari 12 |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | 12 dari 12 |
| Seluruh alur lewat browser, tiga bahasa | `npm --prefix e2e test` | 27 dari 27 |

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
