# Pengukuran log Merkle

`npm --prefix server run bench`, 2 Januari 2027, di satu laptop Windows dengan database tertanam. Nilai tengah dalam milidetik.

| Jumlah sidik | Menambah | Checkpoint | Membuat bukti | Checkpoint cara lama |
|---:|---:|---:|---:|---:|
| 1.000 | 2,9 | 6,3 | 3,8 | 24,5 |
| 10.000 | 2,6 | 4,4 | 3,1 | 182,8 |
| 100.000 | 1,7 | 4,1 | 3,0 | 1.648,9 |

Cara lama naik sebanding jumlah sidik. Cara baru hanya membaca simpul yang dibutuhkan, sehingga waktunya hampir tidak berubah. Pohonnya juga tidak lagi disimpan di memori server.

Yang masih sebanding jumlah sidik: `audit:verify`, karena memang menghitung ulang semuanya, dan migrasi `004`, sekali saja.

Belum diukur: lebih dari 100.000 sidik, banyak penerbit sekaligus, dan waktu di Vercel. Neon hanya dipakai untuk uji benar atau salah, bukan kecepatan.
