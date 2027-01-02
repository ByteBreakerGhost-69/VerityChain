# Keamanan smart contract

`contracts/src/VerityAnchor.sol`, Solidity 0.8.28, tanpa dependency, tanpa proxy, tidak bisa menerima dana.

**Status pemasangan publik: BLOCKED.** ETH uji belum tersedia. Kontrak hanya pernah berjalan di Hardhat lokal (ID 31337).

| Peran | Boleh | Tidak boleh |
|---|---|---|
| Penulis | menambah catatan dengan ukuran yang lebih besar | mengganti peran, menjeda, mengubah catatan lama |
| Pemilik | mengganti penulis, menjeda, menawarkan kepemilikan | menambah atau mengubah catatan dengan alamatnya sendiri |

Pemilik **mampu** menunjuk penulis baru. Itu kewenangan yang disengaja supaya kunci bocor bisa diganti, jadi pemilik sebaiknya multisig.

## Yang selalu benar

- Ukuran hanya naik, paling banyak 1.000.000 per catatan, dan catatan lama tidak pernah berubah.
- Pemilik dan penulis tidak pernah alamat yang sama, termasuk setelah kepemilikan berpindah.
- Hanya ukuran dan akar yang masuk ke rantai. Tidak ada data pribadi.

Kontrak tidak memanggil kontrak lain, jadi tidak ada jalan untuk reentrancy.

## Slither 0.11.6

102 pemeriksa menghasilkan 4 temuan dari 3 jenis, semuanya disengaja dan dikecualikan di CI:

| Pemeriksa | Alasan aman |
|---|---|
| `incorrect-equality` (2) | Membandingkan hash dan sisa langkah pohon, bukan saldo |
| `timestamp` | Salah baca: yang dibandingkan akar, bukan waktu |
| `missing-zero-check` | `offerOwnership(0)` adalah cara membatalkan tawaran |

Kontrak ini **belum diaudit pihak independen**.
