# Laporan uji blockchain lokal

Tanggal: 1 Januari 2027. Kode: commit `08dcf98` ditambah perubahan lokal yang belum di-commit. Hardhat 3.25.0, Node 24.18.0, Windows 11.

| Bagian | Status | Hasil |
|---|---|---|
| Smart contract | LOLOS | 12 dari 12 |
| Merkle root dan `verify()` | LOLOS | 11 dari 11 pemeriksaan |
| Integrasi server dan kontrak | LOLOS setelah perbaikan | 12 dari 12. Sebelum perbaikan: putaran 1 11 dari 12, putaran 2 12 dari 12 |
| Backend | LOLOS | 29 dari 29, cek tipe tanpa kesalahan |
| Pemasangan publik (Base Sepolia) | **BLOCKED** | ETH uji belum tersedia. Kontrak belum terpasang |

## Temuan yang sudah diperbaiki: urutan riwayat bisa terbalik

Sebelum perbaikan, uji "menunggu konfirmasi, lalu bukti bisa diperiksa langsung di kontrak" kadang gagal. Riwayat kredensial menampilkan "tercatat di blockchain" sebelum "masuk log".

- **Penyebab:** `server/src/credentials.ts` (fungsi `order`) mengurutkan menurut waktu dan hanya memberi toleransi 1 detik untuk jam blok. Jika jam blok tertinggal lebih jauh, urutannya terbalik.
- **Bukti:** skenario ini diulang empat kali bersamaan; tiga gagal. Waktu blok `09:59:08.000`, waktu log `09:59:09.229`.
- **Dampak:** hanya urutan tampilan. Pada putaran yang gagal, hasil periksa kredensial dan bukti di kontrak tetap benar.
- **Bisa terjadi di luar uji:** ya, jika jam server dan jam rantai berselisih lebih dari 1 detik.
- **Perbaikan:** pencatatan di blockchain kini selalu diurutkan setelah masuk log, berapa pun selisih jamnya. Waktu yang tampil tetap waktu blok yang asli.
- **Uji tambahan:** jam blok dimundurkan 1 jam. Uji ini gagal pada kode lama dan lolos pada kode baru. Setelah perbaikan, uji kontrak, integrasi, backend, dan cek tipe dijalankan ulang dan semuanya lolos. Pemeriksaan Merkle tidak diulang karena kodenya tidak berubah.

## Merkle root dan verifikasi

Akar dihitung ulang dengan kode terpisah yang ditulis dari definisi RFC 6962, lalu dibandingkan dengan server dan kontrak pada 12 ukuran log (1 sampai 100).

| Pemeriksaan | Hasil |
|---|---|
| Akar server sama dengan hitungan independen | 12 dari 12 |
| Akar dan waktu blok tersimpan di kontrak | 12 dari 12 |
| Peristiwa `Anchored` cocok | 12 dari 12 |
| `verify()` menerima bukti benar | 283 dari 283 |
| `verify()` menolak bukti palsu | 1.696 dari 1.696 |
| Menimpa catatan, ukuran mundur, akar kosong | Ditolak |
| Penulisan oleh selain penulis, termasuk pemilik | Ditolak |
| ID rantai 31337 dan `logId` | Benar |

Uji integrasi juga mencakup RPC mati, transaksi macet, reorganisasi rantai, kontrak dijeda, dua server sekaligus, dan akar database yang diubah (terdeteksi sebagai `tampered`).

## Tidak ada transaksi publik

- Selama uji integrasi, backend, dan Merkle, setiap koneksi proses Node dicatat dan alamat luar diblokir. Semua koneksi yang tercatat menuju `127.0.0.1` atau `localhost`; tidak ada upaya ke luar.
- Uji smart contract berjalan di EVM dalam proses Hardhat, tanpa RPC. Uji ini dijalankan tanpa pencatat koneksi.
- Semua transaksi memakai dompet uji Hardhat yang diketahui umum di rantai 31337. Tidak ada dana sungguhan.
- `server/.env` di folder ini belum ada, jadi server belum tersambung ke kontrak mana pun. Draf pemasangan Base Sepolia tidak berisi transaksi maupun alamat kontrak.

## Belum diuji

MetaMask asli, Base Sepolia, dan audit keamanan independen.

## Menjalankan ulang

```powershell
npm --prefix contracts run build
npm --prefix contracts test
npm --prefix server run test:chain
npm --prefix server test
```

Skrip pembanding Merkle dan pemblokir koneksi bersifat sementara dan tidak disimpan di repo.
