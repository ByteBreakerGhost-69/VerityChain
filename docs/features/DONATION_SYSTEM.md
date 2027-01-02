# Dukungan

Halaman `#/dukung`. Sifatnya sukarela dan tidak memengaruhi penerbitan, akses, atau hasil pemeriksaan: kodenya tidak terhubung sama sekali dengan kredensial.

| Cara | Status | Yang dibutuhkan darimu |
|---|---|---|
| MetaMask | tertutup | alamat penerima, jaringan, aset |
| GoPay | tertutup | QRIS statis atau tautan resmi GoPay |

## MetaMask

Halaman hanya menampilkan alamat, kode QR, dan tombol salin. Ini lebih aman daripada menghubungkan dompet: tidak ada izin, tanda tangan, atau transaksi yang diminta situs.

| Variabel | Isi |
|---|---|
| `DONATE_CRYPTO_ADDRESS` | alamat publik, disalin persis dari dompet |
| `DONATE_CHAIN_ID` | 1 Ethereum, 10 OP Mainnet, 137 Polygon, 8453 Base, 42161 Arbitrum One |
| `DONATE_ASSET` | `ETH`, `POL`, atau nama token |
| `DONATE_TOKEN` | alamat kontrak, hanya kalau asetnya token |

Jaringan uji seperti Base Sepolia ditolak. Huruf besar-kecil alamat diperiksa (EIP-55) supaya salah ketik ketahuan. Pakai alamat yang berbeda dari dompet pemilik atau penulis kontrak.

## GoPay

| Variabel | Isi |
|---|---|
| `DONATE_QRIS` | teks di dalam kode QRIS statismu, diawali `000201` |
| `DONATE_GOPAY_URL` | tautan dari `gopay.co.id` atau `gojek.link` |

Kode pemeriksa, negara, mata uang, dan jenis QRIS diperiksa. Nama pedagang ditampilkan supaya pendukung bisa mencocokkannya.

## Pembayaran tidak dipantau

Situs **tidak pernah** menyatakan pembayaran berhasil. Tidak ada titik masuk notifikasi, tabel pembayaran, atau isian hash transaksi, jadi tidak ada yang bisa dipalsukan. Pendukung melihat statusnya di aplikasinya sendiri, dan kamu melihatnya di dompet atau GoPay Merchant.

Karena itu uji notifikasi palsu, ganda, atau terlambat **tidak berlaku** untuk rancangan ini. Yang diuji: titik masuk semacam itu memang tidak ada. Kalau nanti memakai API pembayaran, semua uji itu wajib dibuat dulu.

Tidak ada data pendukung yang dicatat. Kamu sendiri yang perlu memastikan kewajiban pajak dan aturan penggalangan dana.
