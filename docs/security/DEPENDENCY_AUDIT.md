# Audit dependency

Dijalankan 2 Januari 2027 dengan `npm audit`, npm, dan lockfile per folder.

| Folder | Sebelum | Sesudah |
|---|---|---|
| `server` | 0 | 0 |
| `web` | 0 | 0 |
| `contracts` | 3 tinggi | 0 |
| `e2e` | 0 | 0 |

## GHSA-mrhx-c7xc-m3w5

Zod di bawah 4.6.6 bisa menghabiskan memori saat memeriksa koleksi besar yang dibatasi. Hardhat 3.25.0 membawa zod 3.25.76.

- **Terpakai?** Hanya saat membangun dan menguji kontrak di komputer pengembang. Tidak ikut ke server atau image Docker.
- **Perbaikan:** `overrides` di `contracts/package.json` memaksa zod 4.6.7. Saran `npm audit fix --force` tidak dipakai karena menurunkan Hardhat ke versi 2.
- **Bukti:** build, 15 uji kontrak, 12 uji rantai, dan pemasangan lokal tetap lolos.
- **Catatan:** Hardhat belum resmi mendukung zod 4. Hapus `overrides` setelah Hardhat memperbaruinya.

Versi zod di semua folder sekarang 4.6.7.

## Kebijakan

- Kerentanan kritis atau tinggi yang ikut ke produksi ditangani dalam 7 hari, yang hanya di alat pengembangan dalam 30 hari.
- Dependabot membuka usulan mingguan untuk versi kecil. Tidak ada yang digabung otomatis.
- CI menolak kerentanan tinggi, memeriksa tanda tangan paket server, dan mencari rahasia di seluruh riwayat Git.
- Versi besar dinaikkan satu per satu dengan semua uji dijalankan.
