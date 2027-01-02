<img src="docs/gambar/spanduk-id.png" alt="VerityChain: Buktikan yang perlu saja" width="100%">

**Bahasa Indonesia** · [English](README.en.md) · [简体中文](README.zh-CN.md)

<table>
<tr>
<td width="300" valign="middle">
<a href="https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4"><img src="docs/gambar/cuplikan.webp" alt="Cuplikan video tutorial. Klik untuk memutar" width="290"></a>
</td>
<td valign="middle">

**[Tonton video tutorial](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@3f585f1d1a71/veritychain-tutorial-id.mp4)**<br>
Dari GitHub sampai semua pengujian selesai, langkah demi langkah. 15 menit, tanpa audio: semua penjelasan tertulis di layar.<br>
Video yang sama: [English](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@5137b0f22d8a/veritychain-tutorial-en.mp4) · [简体中文](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@ef0d77d7f9da/veritychain-tutorial-zh.mp4)

Lembaga menerbitkan sertifikat yang ditandatangani. Pemiliknya memilih bagian mana yang diperlihatkan. Pemeriksa langsung tahu apakah sertifikat itu asli dan masih berlaku.

**[Coba di komputermu](#menjalankan-di-laptop)** · [Daftar bab](docs/tutorial/VIDEO_CHAPTERS.md) · [Laporan uji](docs/tutorial/TEST_REPORT.md)

</td>
</tr>
</table>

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

Bahasanya mengikuti lokasi: **Indonesia** di Indonesia, **Mandarin** di Tiongkok, dan **Inggris** di tempat lain. Bahasa juga bisa diganti lewat tombol. Ada dua gaya, **Biasa** dan **Pixel**, dengan tema terang dan gelap.

<table>
<tr>
<td align="center" valign="bottom"><a href="docs/gambar/beranda.png"><img src="docs/gambar/beranda.png" width="190" alt="Beranda"></a><br><sub>Beranda</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/terbit.png"><img src="docs/gambar/terbit.png" width="190" alt="Menerbitkan"></a><br><sub>Menerbitkan</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/verifikasi.png"><img src="docs/gambar/verifikasi.png" width="190" alt="Memeriksa"></a><br><sub>Memeriksa</sub></td>
<td align="center" valign="bottom"><a href="docs/gambar/hp.png"><img src="docs/gambar/hp.png" width="168" alt="Di HP"></a><br><sub>Di HP</sub></td>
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
| Backend | `npm --prefix server test` | 55 dari 55 |
| Smart contract | `npm --prefix contracts test` | 15 dari 15 |
| Server dan kontrak di Hardhat lokal | `npm --prefix server run test:chain` | 12 dari 12 |
| Seluruh alur lewat browser, tiga bahasa | `npm --prefix e2e test` | 38 dari 38 |

Rincian, kesalahan yang ditemukan, dan yang belum diuji ada di [hasil uji](docs/testing/TEST_RESULTS.md).

## Status project

| Bagian | Status |
|---|---|
| Antarmuka dan backend | Berjalan dan teruji di komputer lokal |
| Blockchain | Teruji di Hardhat lokal. **Belum terpasang di jaringan publik** |
| Beta publik | Berkas pemasangan gratis sudah siap, belum terpasang. Lihat [panduannya](docs/deployment/DEPLOYMENT_GUIDE.md) |
| Templat ijazah dan transkrip nilai | Belum dibuat |
| Audit keamanan independen dan tinjauan hukum | Belum dilakukan, wajib sebelum dipakai umum |
| Lisensi | Belum dipilih. Kode ini bisa dibaca, tetapi belum ada izin untuk memakai ulang atau menyebarkannya |

<details>
<summary><b>Memasang untuk produksi</b></summary>

1. Buat kunci: `npm --prefix server run admin -- keys:generate`, simpan di pengelola rahasia, dan cadangkan terpisah dari database.
2. Salin `server/.env.example` ke `server/.env` lalu isi. Server menolak menyala jika ada yang kurang.
3. Letakkan di belakang proxy HTTPS, lalu isi `TRUST_PROXY` dengan jumlah proxynya.
4. `docker compose up -d --build`
5. Jadwalkan pencadangan dan `npm run admin -- audit:verify`.

</details>

## Dokumentasi

- [Rancangan backend dan ancaman](docs/BACKEND.md)
- [Blockchain dan pemasangan kontrak](docs/BLOCKCHAIN.md)
- [Panduan tutorial](docs/tutorial/README.md)
- [Hasil uji terbaru](docs/testing/TEST_RESULTS.md) dan [laporan pengujian tutorial](docs/tutorial/TEST_REPORT.md)
- [Audit keamanan](docs/security/SECURITY_AUDIT.md), [daftar temuan](docs/security/ISSUE_REGISTER.md), dan [model ancaman](docs/security/THREAT_MODEL.md)
- [Pemasangan gratis](docs/deployment/DEPLOYMENT_GUIDE.md) dan [cadangan](docs/deployment/BACKUP_AND_RECOVERY.md)
- [Kontak](docs/features/CONTACT_AND_CONNECT.md) dan [dukungan](docs/features/DONATION_SYSTEM.md)
