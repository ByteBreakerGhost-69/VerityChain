# Migrasi database

Berkas di `server/migrations/` dijalankan berurutan saat server atau perintah admin menyala. Tiap berkas berjalan dalam satu transaksi, dijaga kunci supaya beberapa server tidak bertabrakan, dan checksumnya dicatat.

| Berkas | Isi | Bisa dibalik |
|---|---|---|
| `001_awal.sql` | skema awal | tidak |
| `002_blockchain.sql` | catatan rantai | tidak |
| `003_bahasa.sql` | bahasa surel | tidak |
| `004_penguatan.sql` | simpul Merkle, ikatan pemegang, permintaan bukti | tidak |
| `005_dua_langkah_dan_privasi.sql` | verifikasi dua langkah, persetujuan ketentuan, tawaran dompet | tidak |
| `006_ijazah.sql` | penanda templat pendamping dokumen resmi | tidak |

Semua hanya menambah. Tidak ada kredensial, akun, atau catatan yang dihapus. Untuk kembali, pulihkan cadangan.

- Berkas yang sudah dipakai tidak boleh diubah. Server menolak menyala kalau checksumnya berbeda. Buat berkas baru.
- Kalau sebuah migrasi gagal, transaksinya dibatalkan dan server tidak menyala.
- `004` menghitung simpul untuk semua sidik lama. Pada log yang sangat besar ini bisa kena batas waktu 15 detik per pernyataan. Batas itu belum diukur.

Uji naik versi ada di `server/test/migrasi.test.ts`: log berisi 0 sampai 64 sidik dari skema lama mendapat simpul yang benar.
