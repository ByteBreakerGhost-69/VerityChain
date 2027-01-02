<p align="center">
  <a href="https://verity-chain.vercel.app">
    <img src="docs/gambar/spanduk-id.png" alt="VerityChain — Buktikan Hanya yang Diperlukan." width="100%">
  </a>
</p>

<h1 align="center">VerityChain</h1>

<p align="center">
  <strong>Buktikan hanya yang diperlukan.</strong><br>
  Kredensial digital yang dapat diverifikasi, dengan kendali pengungkapan tetap di tangan pemiliknya.
</p>

<p align="center">
  <a href="https://verity-chain.vercel.app"><img src="https://img.shields.io/badge/BUKA%20APLIKASI-VerityChain-6957D5?style=for-the-badge" alt="Buka VerityChain"></a>
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/ByteBreakerGhost-69/VerityChain/ci.yml?branch=main&label=CI&style=for-the-badge" alt="Status CI"></a>
</p>

<p align="center">
  <a href="README.md"><strong>Bahasa Indonesia</strong></a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 18">
  <img src="https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white" alt="Solidity 0.8.28">
  <img src="https://img.shields.io/badge/License-Belum%20ditetapkan-lightgrey" alt="Lisensi belum ditetapkan">
</p>

---

> [!IMPORTANT]
> **Status pengembangan:** VerityChain masih terus dikembangkan. Situs publik saat ini berjalan pada layanan gratis, sehingga ketersediaan, kuota, dan waktu respons dapat terbatas. Audit keamanan independen dan tinjauan hukum belum selesai. Jangan gunakan untuk menerbitkan ijazah sungguhan atau dokumen yang memiliki konsekuensi hukum.

## Daftar isi

- [Tentang VerityChain](#tentang-veritychain)
- [Demo dan tampilan](#demo-dan-tampilan)
- [Fitur utama](#fitur-utama)
- [Cara kerja](#cara-kerja)
- [Teknologi dan struktur](#teknologi-dan-struktur)
- [Menjalankan di laptop](#menjalankan-di-laptop)
- [Pengujian](#pengujian)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Status dan batasan](#status-dan-batasan)
- [Dokumentasi](#dokumentasi)

## Tentang VerityChain

VerityChain adalah platform kredensial digital yang membantu lembaga menerbitkan kredensial bertanda tangan digital. Pemilik kredensial dapat memilih informasi yang ingin dibagikan, sementara pemeriksa dapat memeriksa keaslian dan statusnya tanpa harus memiliki akun.

Tujuan utamanya sederhana:

| Prinsip | Artinya |
|---|---|
| **Privasi sejak awal** | Pemilik memilih bagian informasi yang dibuka kepada pemeriksa. |
| **Dapat diverifikasi** | Pemeriksa dapat memeriksa bukti dan status kredensial. |
| **Jejak yang dapat diperiksa** | Log transparansi menggunakan struktur Merkle untuk membantu mendeteksi perubahan. |

## Demo dan tampilan

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">
    <img src="docs/gambar/cuplikan-tur.webp" alt="Cuplikan tur produk VerityChain — klik untuk membuka video" width="82%">
  </a>
</p>

<p align="center">
  <strong><a href="https://verity-chain.vercel.app">Buka aplikasi</a></strong> ·
  <a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4">Tonton tur produk (3 menit 26 detik)</a> ·
  <a href="docs/media/veritychain-product-walkthrough.srt">Baca teks tur (SRT)</a>
</p>

Tur produk tidak menggunakan audio; penjelasan ditampilkan sebagai teks di layar.

### Cuplikan antarmuka

<table>
  <tr>
    <td align="center" width="33%">
      <a href="docs/gambar/beranda.png"><img src="docs/gambar/beranda.png" alt="Halaman beranda" width="100%"></a>
      <sub><strong>Beranda</strong></sub>
    </td>
    <td align="center" width="33%">
      <a href="docs/gambar/terbit.png"><img src="docs/gambar/terbit.png" alt="Halaman penerbitan kredensial" width="100%"></a>
      <sub><strong>Penerbitan</strong></sub>
    </td>
    <td align="center" width="33%">
      <a href="docs/gambar/verifikasi.png"><img src="docs/gambar/verifikasi.png" alt="Halaman pemeriksaan kredensial" width="100%"></a>
      <sub><strong>Verifikasi</strong></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="docs/gambar/ringkasan.png"><img src="docs/gambar/ringkasan.png" alt="Ringkasan penerbit" width="100%"></a>
      <sub><strong>Ringkasan penerbit</strong></sub>
    </td>
    <td align="center">
      <a href="docs/gambar/kontak.png"><img src="docs/gambar/kontak.png" alt="Halaman kontak" width="100%"></a>
      <sub><strong>Kontak</strong></sub>
    </td>
    <td align="center">
      <a href="docs/gambar/hp.png"><img src="docs/gambar/hp.png" alt="Tampilan pada perangkat seluler" width="88%"></a>
      <sub><strong>Tampilan seluler</strong></sub>
    </td>
  </tr>
</table>

Semua cuplikan diambil dari aplikasi yang berjalan menggunakan data contoh. Antarmuka menyediakan dua gaya visual, **Biasa** dan **Pixel**, masing-masing dengan tema terang dan gelap. Bahasa yang tersedia adalah Indonesia, Inggris, dan Mandarin; bahasa dapat diganti langsung tanpa memuat ulang halaman.

### Video tutorial

- **Bahasa Indonesia:** [Jalankan VerityChain dari GitHub sampai pengujian](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4) — sekitar 15 menit.
- **English:** [English tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4).
- **简体中文：** [中文教程](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4).

## Fitur utama

### Empat peran dalam satu alur

<table>
  <tr>
    <td width="64" align="center"><img src="docs/gambar/ikon-penerbit.png" width="44" alt="Ikon penerbit"></td>
    <td>
      **Penerbit**<br>
      Menyusun templat, menerbitkan, menangguhkan, dan mencabut kredensial; mengelola anggota, kunci, dan jejak audit.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemegang.png" width="44" alt="Ikon pemegang"></td>
    <td>
      **Pemegang**<br>
      Menyimpan kredensial di dompet, membagikan sebagian isinya melalui kode atau QR, menarik akses, dan membuat bukti langsung dari perangkat.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pemeriksa.png" width="44" alt="Ikon pemeriksa"></td>
    <td>
      **Pemeriksa**<br>
      Memeriksa kode atau meminta bukti langsung tanpa akun. Hasil pemeriksaan menjelaskan apa yang terbukti dan apa yang tidak.
    </td>
  </tr>
  <tr>
    <td align="center"><img src="docs/gambar/ikon-pengelola.png" width="44" alt="Ikon pengelola"></td>
    <td>
      **Pengelola platform**<br>
      Meninjau dan membekukan penerbit tanpa dapat melihat isi kredensial.
    </td>
  </tr>
</table>

### Peta kemampuan

| Kemampuan | Status |
|---|---|
| Menerbitkan, membagikan sebagian, memeriksa, menangguhkan, dan mencabut kredensial | <span>✅ Dibuat dan diuji</span> |
| Bukti langsung yang terikat ke perangkat pemegang (SD-JWT+KB) | ✅ Dibuat dan diuji |
| Verifikasi dua langkah, unduh data pribadi, dan kebijakan privasi | ✅ Dibuat dan diuji; naskah hukum belum ditinjau ahli |
| Pengiriman ke dompet lain melalui OpenID4VCI | 🧪 Diuji dengan pustaka pihak ketiga; nonaktif secara bawaan |
| Log transparansi dengan bukti Merkle (RFC 6962) dan jejak audit | ✅ Dibuat dan diuji |
| Pencatatan Merkle root ke blockchain | 🧪 Eksperimental; baru diuji pada Hardhat lokal |
| Salinan digital ijazah dan transkrip | ✅ Tersedia; [mendampingi](docs/features/IJAZAH_DAN_TRANSKRIP.md) dokumen resmi, bukan menggantikannya |
| Unggah berkas ijazah atau transkrip | Tidak tersedia; lihat [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) |

## Cara kerja

Alur utamanya menghubungkan penerbit, pemegang, dan pemeriksa. Informasi yang tidak dipilih pemegang tetap tidak dibagikan.

```mermaid
flowchart LR
  A["Penerbit"] -->|isi klaim| B["Tanda tangan digital"]
  B -->|kredensial| C["Dompet pemegang"]
  C --> D["Pilih bagian yang dibuka"]
  D --> E["Bukti terikat ke perangkat"]
  E -->|kode atau QR| F["Pemeriksa"]
  F -->|periksa status| G["Aktif, ditangguhkan, atau dicabut"]
  B -->|sidik saja| H["Log transparansi Merkle"]
  F -->|periksa bukti| H
  H -.->|Merkle root| I["Blockchain opsional"]
```

**Batas privasi:** nama dan nilai kredensial tidak dimasukkan ke log atau blockchain. Log menyimpan sidik, sedangkan blockchain (jika diaktifkan) menerima ukuran log dan Merkle root.

## Teknologi dan struktur

| Bagian | Tanggung jawab | Teknologi utama |
|---|---|---|
| <code>web/</code> | Antarmuka pengguna | React 19, TypeScript 7, Vite 8 |
| <code>server/</code> | API, aturan aplikasi, dan penyimpanan | Node.js 24, Hono 5, PostgreSQL |
| <code>contracts/</code> | Smart contract <code>VerityAnchor</code> | Solidity 0.8.28, Hardhat 3 |
| <code>e2e/</code> | Pengujian alur melalui browser | Playwright, axe-core |

## Menjalankan di laptop

### Persyaratan

- [Node.js](https://nodejs.org) versi 24 atau lebih baru.
- Git.

Database pengembangan dibuat otomatis. Ikuti perintah berikut dari terminal:

### 1. Ambil kode dan pasang dependensi

<pre><code>git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci</code></pre>

### 2. Jalankan backend

Buka terminal pertama:

<pre><code>npm --prefix server run dev</code></pre>

Backend berjalan pada port <code>8787</code>.

### 3. Jalankan frontend

Buka terminal kedua:

<pre><code>npm --prefix web run dev</code></pre>

Frontend berjalan pada port <code>5173</code>. Buka **http://localhost:5173** di browser.

### Konfirmasi akun saat pengembangan

Surel tidak dikirim ke internet pada mode pengembangan. Tautan konfirmasi ditulis ke folder <code>server/data/surel/</code>. Buka berkas terbaru di folder tersebut untuk mengambil tautannya.

### Menjadikan akun sebagai pengelola platform

Daftar dan konfirmasi akun terlebih dahulu. Hentikan backend, lalu jalankan:

<pre><code>npm --prefix server run admin -- platform:grant surelmu@contoh.id</code></pre>

Pengelola tidak dapat menyetujui organisasi yang diajukannya sendiri. Untuk menguji alur persetujuan secara penuh, gunakan dua akun berbeda.

<details>
  <summary><strong>Pemecahan masalah</strong></summary>

  | Gejala | Langkah yang dicoba |
  |---|---|
  | Database pengembangan sedang dipakai | Pastikan backend lain sudah dihentikan, lalu ulangi perintah. |
  | Halaman terbuka, tetapi tidak bisa masuk atau memeriksa | Pastikan backend berjalan di terminal pertama. |
  | Port 8787 atau 5173 sudah dipakai | Hentikan program yang menggunakan port tersebut, lalu jalankan ulang. |
  | Pengujian browser tidak menemukan Chromium | Jalankan <code>npm --prefix e2e run browser</code>, atau gunakan browser yang tersedia melalui <code>UJI_CHANNEL=msedge</code> atau <code>UJI_CHANNEL=chrome</code>. |

</details>

## Pengujian

Pengujian lokal tidak memerlukan transaksi blockchain publik maupun dana sungguhan.

### Perintah pengujian utama

<pre><code>npm --prefix contracts ci
npm --prefix contracts run build
npm --prefix e2e ci
npm --prefix e2e run browser
npm --prefix web run build</code></pre>

### Pemeriksaan otomatis

GitHub Actions menjalankan pemeriksaan pada beberapa lapisan:

- Backend dan pemeriksaan tipe.
- PostgreSQL 18, pencadangan, dan pemulihan.
- Smart contract serta integrasi blockchain lokal.
- Antarmuka dan pengujian end-to-end melalui browser.
- Docker Compose dalam konfigurasi produksi.
- Audit dependensi, pemindaian image, SBOM, dan pencarian rahasia.

Lihat [workflow CI](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml) untuk hasil terbaru dan [hasil pengujian](docs/testing/TEST_RESULTS.md) untuk catatan rinci, termasuk batasan pengujian.

## Keamanan dan privasi

- Isi kredensial dienkripsi di database menggunakan AES-256-GCM.
- Kata sandi disimpan sebagai hash scrypt.
- Pemeriksa hanya menerima klaim yang dibuka oleh pemegang; klaim lain tetap tertutup.
- VerityChain tidak meminta frasa pemulihan, kunci privat, PIN, atau kode OTP pengguna.

> [!WARNING]
> **Audit keamanan independen belum dilakukan.** Pemeriksaan yang tersedia merupakan pemeriksaan internal dan tidak menggantikan audit oleh pihak independen. Jangan gunakan VerityChain untuk ijazah sungguhan atau dokumen yang memiliki konsekuensi hukum sebelum audit keamanan dan tinjauan hukum selesai.

Dokumen keamanan:
- [Pemeriksaan keamanan internal](docs/security/SECURITY_AUDIT.md)
- [Model ancaman](docs/security/THREAT_MODEL.md)
- [Tinjauan kriptografi](docs/security/CRYPTOGRAPHY_REVIEW.md)
- [Daftar temuan keamanan](docs/security/ISSUE_REGISTER.md)

## Status dan batasan

| Area | Kondisi saat ini |
|---|---|
| Antarmuka dan backend | Berjalan dan diuji |
| Situs publik | [verity-chain.vercel.app](https://verity-chain.vercel.app) — berjalan pada hosting gratis; permintaan pertama dapat lebih lambat |
| Pendaftaran beta publik | Terbuka; surel konfirmasi dikirim melalui Brevo. Periksa folder spam bila belum diterima |
| Blockchain | Teruji pada Hardhat lokal; belum dipasang di jaringan publik |
| Dukungan/donasi | Ditutup |
| Audit independen dan tinjauan hukum | Belum dilakukan; wajib sebelum penggunaan nyata |
| Lisensi | Belum dipilih. Kode dapat dibaca publik, tetapi izin penggunaan ulang dan distribusi belum ditetapkan |

## Dokumentasi

| Topik | Referensi |
|---|---|
| Arsitektur dan rancangan | [Backend](docs/BACKEND.md) · [Blockchain](docs/BLOCKCHAIN.md) · [Kesesuaian PRD](docs/PRD_TRACEABILITY.md) |
| Keputusan produk | [Keputusan unggah ijazah](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) |
| Keamanan | [Audit internal](docs/security/SECURITY_AUDIT.md) · [Daftar temuan](docs/security/ISSUE_REGISTER.md) · [Audit dependensi](docs/security/DEPENDENCY_AUDIT.md) |
| Pemasangan dan operasi | [Panduan pemasangan](docs/deployment/DEPLOYMENT_GUIDE.md) · [Variabel lingkungan](docs/deployment/ENVIRONMENT_VARIABLES.md) · [Cadangan dan pemulihan](docs/deployment/BACKUP_AND_RECOVERY.md) |
| Pengujian | [Hasil pengujian](docs/testing/TEST_RESULTS.md) · [Strategi pengujian](docs/testing/TEST_STRATEGY.md) · [Laporan tutorial](docs/tutorial/TEST_REPORT.md) |
| Panduan tambahan | [Bab video](docs/tutorial/VIDEO_CHAPTERS.md) · [Kontak](docs/features/CONTACT_AND_CONNECT.md) · [Dukungan](docs/features/DONATION_SYSTEM.md) |

---

<p align="center">
  <strong>VerityChain</strong><br>
  <sub>Buktikan hanya yang diperlukan.</sub><br>
  <a href="https://verity-chain.vercel.app">Aplikasi</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/issues">Laporkan masalah</a> ·
  <a href="https://github.com/ByteBreakerGhost-69/VerityChain/actions">Lihat CI</a>
</p>
