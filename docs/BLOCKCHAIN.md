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
- Satu catatan menaikkan ukuran paling banyak 1.000.000, supaya kunci penulis yang bocor tidak bisa mematikan kontrak sekaligus.
- Skrip pemasangan menolak jaringan utama kecuali `IZINKAN_JARINGAN_UTAMA` diisi nomor jaringannya.
- **Penulis** hanya bisa menambah catatan. **Pemilik** hanya bisa mengganti penulis, menjeda, dan memindahkan kepemilikan dalam dua langkah. Kontrak menolak kalau keduanya alamat yang sama; di produksi pemilik sebaiknya multisig.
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

### Lewat MetaMask (disarankan)

1. Buat akun baru di MetaMask khusus proyek ini, jangan akun yang menyimpan aset.
2. Ambil ETH uji dari salah satu [faucet di daftar resmi Base](https://docs.base.org/base-chain/tools/network-faucets.md). Kebutuhannya sekitar 0,001 ETH.
3. Jalankan, lalu buka tautan yang muncul di peramban yang memasang MetaMask:

   ```powershell
   npm --prefix contracts run pasang
   ```

4. Setujui dua transaksi: memasang kontrak dan mengisi saldo dompet penulis.
5. Nyalakan ulang server API. Bagian Blockchain di halaman Pengelolaan menampilkan saldo dan catatan terakhir.

Kunci MetaMask tidak pernah dibaca. Dompet **penulis** dibuat di laptop dan langsung ditulis ke `server/.env`. Jika terminal tertutup di tengah jalan, jalankan lagi; prosesnya dilanjutkan.

### Lewat baris perintah

Untuk pemilik multisig atau pemasangan terpisah, pakai `contracts/scripts/deploy.ts` dengan `RPC_URL`, `CHAIN_ID`, `APP_ORIGIN`, `OWNER`, dan `WRITER`. Kunci pemasang diminta secara tersembunyi.

`APP_ORIGIN` ikut menentukan identitas log di kontrak. Kontrak yang dipasang untuk `localhost` tidak bisa dipakai untuk domain asli; pasang kontrak baru saat rilis.

**Jangan pernah mengirim kunci privat lewat obrolan atau menyimpannya di git.** `server/.env` sudah dikecualikan. Jika kunci penulis bocor, pemilik memanggil `setWriter` dengan alamat baru; pencuri kunci hanya bisa menambah catatan palsu, tidak mengubah yang lama, dan server akan berhenti dengan peringatan.

## Uji

```
npm --prefix contracts run build
npm --prefix contracts test
npm --prefix server run test:chain
```

`npm run admin -- audit:verify` di `server/` juga membandingkan semua catatan dengan isi kontrak.
