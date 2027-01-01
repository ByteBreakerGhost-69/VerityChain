# Blockchain di VerityChain

## Apa yang masuk ke rantai

Hanya dua nilai per catatan: **ukuran log** dan **akar Merkle**. Satu akar mewakili semua kredensial yang terbit sampai saat itu. Nama, klaim, kode, dan identitas penerbit tidak pernah dikirim. Tidak ada token.

| Dibuktikan | Tidak dibuktikan |
|---|---|
| Sidik sudah ada sebelum waktu blok | Pernyataan penerbit benar |
| Server tidak bisa mengubah atau menghapus sidik lama diam-diam | Pembawa kredensial adalah pemiliknya |
| Siapa pun bisa memeriksa tanpa bantuan kami | Status terbaru (dicabut atau tidak); itu tetap dari daftar status penerbit |

Aplikasi tetap bekerja penuh tanpa blockchain. Jika jaringan atau RPC terganggu, hasil pemeriksaan menulis "masih menunggu atau belum bisa dibaca", bukan "palsu".

## Kontrak

`contracts/src/VerityAnchor.sol`

- Ukuran harus selalu naik, jadi catatan lama tidak bisa ditimpa.
- **Penulis** hanya bisa menambah catatan. **Pemilik** hanya bisa mengganti penulis, menjeda, dan memindahkan kepemilikan dalam dua langkah. Keduanya harus alamat berbeda; di produksi pemilik sebaiknya multisig.
- Tidak bisa diperbarui (tanpa proxy) dan tidak bisa menerima dana. Jika perlu versi baru, pasang kontrak baru; yang lama tetap bisa dibaca.
- `verify(entry, index, size, proof)` memeriksa bukti langsung di kontrak. Berkas dari tombol "Unduh bukti blockchain" berisi semua nilainya.

Kontrak ini **belum diaudit pihak independen**.

## Kondisi gagal yang ditangani

| Kondisi | Yang terjadi |
|---|---|
| Server mati setelah menandatangani | transaksi sudah tersimpan, lalu transaksi yang sama dikirim lagi |
| Transaksi macet 5 menit | diganti dengan biaya lebih tinggi pada nonce yang sama |
| Biaya jaringan melonjak | menunggu sampai di bawah `CHAIN_MAX_FEE_GWEI` |
| Reorganisasi rantai | catatan yang hilang dikirim ulang |
| Beberapa server berjalan | sewa di database memastikan hanya satu yang mengirim |
| Salah jaringan, salah kontrak, kontrak dijeda | tidak mengirim apa pun; pesannya tampil di halaman Pengelolaan |
| Kontrak lebih maju daripada database | berhenti dan memberi peringatan, misalnya setelah memulihkan cadangan lama |

## Memilih jaringan

Kodenya berjalan di jaringan EVM mana pun. Rekomendasi: **uji dulu di Base Sepolia**, lalu putuskan jaringan utama setelah menimbang tabel ini.

| | Ethereum | Base atau L2 sejenis | Rantai samping atau konsorsium |
|---|---|---|---|
| Kekuatan catatan jangka panjang | paling kuat | bergantung pada Ethereum dan pengelola L2 | bergantung pada validatornya sendiri |
| Biaya per catatan | paling tinggi | rendah | biasanya rendah |
| Cocok jika | catatan jarang, misalnya harian | catatan tiap jam | ada aturan yang mewajibkannya |

Karena satu catatan mencakup semua kredensial, jumlah transaksi ditentukan oleh `CHAIN_INTERVAL_MINUTES`, bukan oleh jumlah kredensial. Jarang mencatat di Ethereum juga pilihan yang masuk akal.

Di L2, konfirmasi blok berarti "sudah diterima L2", belum tentu sudah final di Ethereum. Naikkan `CHAIN_CONFIRMATIONS` jika butuh kepastian lebih.

## Memasang di Base Sepolia

Nilai jaringan berikut dari [dokumentasi Base](https://docs.base.org/get-started/connect-to-base): chain ID `84532`, RPC publik `https://sepolia.base.org` (gratis tetapi dibatasi lajunya), penjelajah `https://sepolia.basescan.org`.

1. Siapkan tiga alamat di dompetmu: **pemasang**, **pemilik**, dan **penulis**. Gunakan dompet baru khusus proyek ini, jangan dompet yang menyimpan aset. Penulis cukup diisi saldo kecil untuk biaya.
2. Ambil ETH uji dari faucet untuk pemasang dan penulis.
3. Bangun dan pasang:

   ```powershell
   cd contracts
   npm install
   npm run build
   $env:RPC_URL="https://sepolia.base.org"; $env:CHAIN_ID="84532"; $env:APP_ORIGIN="http://localhost:5173"; $env:OWNER="0x..."; $env:WRITER="0x..."
   node scripts/deploy.ts
   ```

   Kunci pemasang diminta secara tersembunyi dan tidak disimpan. Di node lokal pemasangan memakai sekitar 760 ribu gas.
4. Isi `server/.env` dengan hasilnya (contoh ada di `server/.env.example`), termasuk kunci **penulis**, lalu nyalakan ulang server.
5. Buka halaman Pengelolaan. Bagian Blockchain menampilkan saldo, catatan terakhir, dan galat jika ada.

`APP_ORIGIN` ikut menentukan identitas log di kontrak. Kontrak yang dipasang untuk `localhost` tidak bisa dipakai untuk domain asli; pasang kontrak baru saat rilis.

**Jangan pernah mengirim kunci privat lewat obrolan atau menyimpannya di git.** `server/.env` sudah dikecualikan. Jika kunci penulis bocor, pemilik memanggil `setWriter` dengan alamat baru; pencuri kunci hanya bisa menambah catatan palsu, tidak mengubah yang lama, dan server akan berhenti dengan peringatan.

## Uji

```
npm --prefix contracts run build
npm --prefix contracts test
npm --prefix server run test:chain
```

`npm run admin -- audit:verify` di `server/` juga membandingkan semua catatan dengan isi kontrak.
