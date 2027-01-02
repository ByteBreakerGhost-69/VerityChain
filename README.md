<img src="docs/gambar/spanduk-id.png" alt="VerityChain — Buktikan Hanya yang Diperlukan." width="100%">

**Bahasa Indonesia** · [English](README.en.md) · [简体中文](README.zh-CN.md)

[![Status CI](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml)

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4"><img src="docs/gambar/cuplikan-tur.webp" alt="Cuplikan tur produk. Klik untuk memutar" width="290"></a>
</td>
<td valign="middle">

Lembaga menerbitkan kredensial digital yang ditandatangani. Pemiliknya memilih bagian mana yang diperlihatkan. Pemeriksa langsung tahu apakah kredensial itu asli dan masih berlaku, tanpa perlu akun.

**[Coba VerityChain](https://verity-chain.vercel.app)** · **[Tonton tur produk](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@c55701963d6f/docs/media/veritychain-product-walkthrough.mp4)**<br>
3 menit 26 detik, tanpa audio. Penjelasannya tertulis di layar. [Berkas MP4](docs/media/veritychain-product-walkthrough.mp4) · [teks SRT](docs/media/veritychain-product-walkthrough.srt)

[Tutorial menjalankan di laptop](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4)<br>
15 menit, dari GitHub sampai semua uji selesai. Direkam dengan tampilan lama, langkahnya masih sama.<br>
Dalam bahasa lain: [English](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4) · [简体中文](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)

[Jalankan di laptop](#jalankan-di-laptop) · [Cara kerja](#cara-kerja) · [Keamanan](#keamanan-dan-privasi) · [Dokumentasi](#dokumentasi)

</td>
</tr>
</table>

## Tampilan

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda.png"><img src="docs/gambar/beranda.png" width="240" alt="Beranda"></a><br><sub>Beranda</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/terbit.png"><img src="docs/gambar/terbit.png" width="240" alt="Menerbitkan"></a><br><sub>Menerbitkan</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/verifikasi.png"><img src="docs/gambar/verifikasi.png" width="240" alt="Memeriksa"></a><br><sub>Memeriksa</sub></td>
</tr>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/ringkasan.png"><img src="docs/gambar/ringkasan.png" width="240" alt="Ringkasan penerbit"></a><br><sub>Ringkasan penerbit</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/kontak.png"><img src="docs/gambar/kontak.png" width="240" alt="Kontak"></a><br><sub>Kontak</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/hp.png"><img src="docs/gambar/hp.png" width="212" alt="Di HP"></a><br><sub>Di HP</sub></td>
</tr>
</table>

Semua gambar diambil dari aplikasi yang berjalan, dengan data contoh.

Ada dua gaya, **Biasa** dan **Pixel**, dengan tema terang dan gelap. Tampilannya lengkap dalam **Bahasa Indonesia, Inggris, dan Mandarin**. Bahasa awalnya mengikuti lokasi, lalu bahasa peramban. Menggantinya langsung di tempat, tanpa memuat ulang halaman.

## Fitur

<table>
<tr>
<td width="52"><img src="docs/gambar/ikon-penerbit.png" width="36" alt=""></td>
<td width="110"><b>Penerbit</b></td>
<td>Menyusun templat, lalu menerbitkan, menangguhkan, dan mencabut kredensial. Mengelola anggota, kunci, dan jejak audit.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemegang.png" width="36" alt=""></td>
<td width="110"><b>Pemegang</b></td>
<td>Menyimpan kredensial di dompet, membagikan sebagian isinya lewat kode atau QR, menarik akses kapan saja, atau membuktikan langsung dari perangkatnya.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pemeriksa.png" width="36" alt=""></td>
<td width="110"><b>Pemeriksa</b></td>
<td>Memeriksa kode atau meminta bukti langsung, tanpa akun. Hasilnya menjelaskan apa yang terbukti dan apa yang tidak.</td>
</tr>
<tr>
<td width="52"><img src="docs/gambar/ikon-pengelola.png" width="36" alt=""></td>
<td width="110"><b>Pengelola</b></td>
<td>Meninjau dan membekukan penerbit tanpa bisa melihat isi kredensial.</td>
</tr>
</table>

| Kemampuan | Keadaan |
|---|---|
| Terbitkan, bagikan sebagian, periksa, tangguhkan, cabut | Jadi dan teruji |
| Bukti langsung yang terikat ke perangkat pemegang (SD-JWT+KB) | Jadi dan teruji |
| Verifikasi dua langkah, unduh data pribadi, dan kebijakan privasi | Jadi dan teruji. Naskah hukumnya belum ditinjau ahli |
| Kirim ke dompet lain lewat OpenID4VCI | Teruji dengan pustaka pihak lain, mati secara bawaan |
| Log terbuka dengan bukti Merkle (RFC 6962) dan jejak audit | Jadi dan teruji |
| Pencatatan Merkle root ke blockchain | Eksperimental, hanya teruji di Hardhat lokal |
| Salinan digital ijazah dan transkrip, untuk kampus dan sekolah | Jadi dan teruji. [Mendampingi](docs/features/IJAZAH_DAN_TRANSKRIP.md) dokumen resmi, bukan menggantikannya |
| Unggah berkas ijazah atau transkrip | Tidak ada. Alasannya ada di [ADR-020](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) |

## Cara kerja

```mermaid
flowchart LR
  A["Penerbit"] -->|isi klaim| B["Tanda tangan digital"]
  B -->|kredensial| C["Dompet pemegang"]
  C --> D["Pilih bagian yang dibuka"] --> E["Bukti terikat ke perangkat"]
  E -->|kode atau QR| F["Pemeriksa"]
  F -->|periksa status| G["Status: aktif, ditangguhkan, dicabut"]
  B -->|sidik saja| H["Log terbuka, pohon Merkle"]
  F -->|cek bukti Merkle| H
  H -.->|Merkle root| I["Blockchain, opsional"]
```

Nama dan nilai tidak pernah masuk ke log atau blockchain. Log hanya berisi sidik, dan blockchain hanya menerima ukuran log dan Merkle root.

| Folder | Isi | Teknologi |
|---|---|---|
| `web/` | Antarmuka | React 19, TypeScript 7, Vite 8 |
| `server/` | API, aturan, dan penyimpanan | Node.js 24, Hono 5, PostgreSQL |
| `contracts/` | Smart contract `VerityAnchor` | Solidity 0.8.28, Hardhat 3 |
| `e2e/` | Uji seluruh alur lewat browser | Playwright, axe-core |

## Jalankan di laptop

Butuh [Node.js](https://nodejs.org) 24 atau lebih baru dan Git. Database pengembangan dibuat otomatis.

```bash
git clone --filter=blob:none https://github.com/ByteBreakerGhost-69/VerityChain.git
cd VerityChain
npm --prefix server ci
npm --prefix web ci
```

Lalu jalankan di dua terminal:

```bash
npm --prefix server run dev   # backend, port 8787
```

```bash
npm --prefix web run dev      # frontend, port 5173
```

Buka http://localhost:5173.

**Konfirmasi akun.** Di pengembangan, surel tidak dikirim ke internet tetapi ditulis ke `server/data/surel/`. Buka berkas terbaru untuk mendapat tautannya.

**Menjadi pengelola.** Daftar dan konfirmasi akun, hentikan backend, lalu jalankan perintah ini. Pengelola tidak bisa menyetujui organisasi yang ia ajukan sendiri, jadi pakai dua akun untuk mencoba alur penuh.

```bash
npm --prefix server run admin -- platform:grant surelmu@contoh.id
```

<details>
<summary><b>Kalau ada yang gagal</b></summary>

- **"Database pengembangan sedang dipakai"** — Backend masih berjalan. Hentikan dulu, lalu ulangi perintahnya.
- **Halaman terbuka, tetapi tidak bisa masuk atau memeriksa** — Backend belum menyala. Jalankan perintah pertama di terminal lain.
- **Port 8787 atau 5173 sudah dipakai** — Tutup program yang memakainya, lalu jalankan lagi.
- **Uji browser tidak menemukan Chromium** — Jalankan `npm --prefix e2e run browser`, atau pakai browser yang ada dengan `UJI_CHANNEL=msedge` atau `UJI_CHANNEL=chrome`.

</details>

## Pengujian

Semua uji berjalan di komputermu, tanpa transaksi publik dan tanpa dana sungguhan.

```bash
npm --prefix contracts ci && npm --prefix contracts run build
npm --prefix e2e ci && npm --prefix e2e run browser
npm --prefix web run build
```

| Uji | Perintah | Hasil terakhir |
|---|---|---|
| Backend | `npm --prefix server test` | 59 dari 59 |
| Smart contract | `npm --prefix contracts test` | 15 dari 15 |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | 12 dari 12 |
| Seluruh alur lewat browser, tiga bahasa | `npm --prefix e2e test` | 48 dari 48 |

CI juga menjalankan backend di PostgreSQL 18, pemulihan cadangan, Docker, Slither, kerentanan npm, dan pencarian rahasia. Rincian dan yang belum diuji ada di [hasil uji](docs/testing/TEST_RESULTS.md).

## Keamanan dan privasi

- Isi kredensial dienkripsi di database (AES-256-GCM), dan kata sandi disimpan sebagai hash scrypt.
- Pemeriksa hanya menerima klaim yang dibuka pemegang. Klaim lain tetap tertutup.
- Situs ini tidak pernah meminta frasa pemulihan, kunci privat, PIN, atau kode OTP.
- **Audit keamanan independen belum dilakukan.** Jangan dipakai untuk ijazah sungguhan sebelum audit dan tinjauan hukum selesai.

Lihat [pemeriksaan internal](docs/security/SECURITY_AUDIT.md), [model ancaman](docs/security/THREAT_MODEL.md), dan [tinjauan kriptografi](docs/security/CRYPTOGRAPHY_REVIEW.md).

## Status project

| Bagian | Status |
|---|---|
| Antarmuka dan backend | Berjalan dan teruji |
| Beta publik | Terbuka di https://verity-chain.vercel.app. Hosting gratis, jadi permintaan pertama bisa lambat |
| Pendaftaran di beta publik | Terbuka. Surel konfirmasi dikirim lewat Brevo, cek juga folder spam |
| Blockchain | Teruji di Hardhat lokal. **Belum terpasang di jaringan publik** |
| Dukungan (donasi) | Ditutup |
| Audit independen dan tinjauan hukum | Belum dilakukan, wajib sebelum dipakai umum |
| Lisensi | Belum dipilih. Kode ini bisa dibaca, tetapi belum ada izin untuk memakai ulang atau menyebarkannya |

## Dokumentasi

- **Rancangan:** [Backend](docs/BACKEND.md) · [Keputusan soal unggah ijazah](docs/architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) · [Blockchain](docs/BLOCKCHAIN.md) · [Kesesuaian dengan PRD](docs/PRD_TRACEABILITY.md)
- **Keamanan:** [Audit internal](docs/security/SECURITY_AUDIT.md) · [Daftar temuan](docs/security/ISSUE_REGISTER.md) · [Dependency](docs/security/DEPENDENCY_AUDIT.md)
- **Pemasangan:** [Panduan](docs/deployment/DEPLOYMENT_GUIDE.md) · [Variabel](docs/deployment/ENVIRONMENT_VARIABLES.md) · [Cadangan](docs/deployment/BACKUP_AND_RECOVERY.md)
- **Pengujian:** [Hasil uji](docs/testing/TEST_RESULTS.md) · [Strategi](docs/testing/TEST_STRATEGY.md) · [Laporan tutorial](docs/tutorial/TEST_REPORT.md)
- **Lainnya:** [Bab video](docs/tutorial/VIDEO_CHAPTERS.md) · [Kontak](docs/features/CONTACT_AND_CONNECT.md) · [Dukungan](docs/features/DONATION_SYSTEM.md)
