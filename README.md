# VerityChain

Penerbitan, penyimpanan, dan verifikasi kredensial digital yang menjaga privasi.

- `web/` antarmuka (React, Vite)
- `server/` API dan semua logika (Node 24, Hono, PostgreSQL)
- `contracts/` kontrak pintar untuk mencatat akar log
- `e2e/` uji seluruh alur lewat browser
- [docs/BLOCKCHAIN.md](docs/BLOCKCHAIN.md) cara kerja, pilihan jaringan, dan pemasangan
- [docs/BACKEND.md](docs/BACKEND.md) rancangan, ancaman, dan batas yang diketahui

## Menjalankan di laptop

Dua terminal, tanpa perlu memasang database:

```
npm --prefix server install
npm --prefix server run dev
```

```
npm --prefix web install
npm --prefix web run dev
```

Buka http://localhost:5173. Di pengembangan, surel tidak dikirim ke internet tetapi ditulis ke `server/data/surel/`. Buka berkas terbaru untuk mendapat tautan konfirmasi.

**Menjadi pengelola platform:** daftar dan konfirmasi akun, hentikan server API, lalu:

```
npm --prefix server run admin -- platform:grant surelmu@contoh.id
```

Pengelola tidak bisa menyetujui organisasi yang ia ajukan sendiri, jadi untuk mencoba alur penuh pakai dua akun.

## Uji

```
npm --prefix server test              # backend
npm --prefix contracts test           # smart contract
npm --prefix server run test:chain    # server dan kontrak di rantai Hardhat lokal
npm --prefix e2e test                 # seluruh alur lewat browser
```

Uji rantai dan browser butuh `npm --prefix contracts ci` dan `npm --prefix contracts run build`. Uji browser juga butuh `npm --prefix web run build`, `npm --prefix e2e ci`, dan `npm --prefix e2e run browser`. Semuanya berjalan di komputermu, tanpa transaksi publik.

Panduan langkah demi langkah dan bahan video ada di [docs/tutorial](docs/tutorial/README.md).

## Produksi

1. Buat kunci: `npm --prefix server run admin -- keys:generate`, simpan di pengelola rahasia, dan cadangkan terpisah dari database.
2. Salin `server/.env.example` ke `server/.env` lalu isi. Server menolak menyala jika ada yang kurang.
3. Letakkan di belakang proxy HTTPS, lalu isi `TRUST_PROXY=1`.
4. `docker compose up -d --build`
5. Jadwalkan pencadangan dan `npm run admin -- audit:verify`.

Sebelum dipakai umum, lakukan tinjauan keamanan independen dan tinjauan hukum.
