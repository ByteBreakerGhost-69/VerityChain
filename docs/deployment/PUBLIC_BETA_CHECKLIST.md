# Daftar periksa beta publik

Jangan menyebut situs ini sudah berjalan sebelum bagian kedua selesai.

## Sebelum dipasang

- [ ] `main` sudah berisi perubahan ini dan CI hijau
- [x] Alamat akhir sudah ditentukan: `https://verity-chain.vercel.app`
- [x] Database dibuat di Neon, Singapore
- [x] Variabel yang bukan rahasia dan kontak diisi di Vercel
- [ ] `MASTER_KEYS` dan `INDEX_KEY` dimasukkan pemiliknya di Vercel
- [ ] Kunci disimpan di dua tempat, terpisah dari database
- [ ] Alamat pengirim Brevo terverifikasi
- [ ] Surel untuk laporan keamanan diisi
- [ ] Lisensi diputuskan
- [ ] Kebijakan privasi ditulis dan ditinjau

## Setelah dipasang

- [ ] `/healthz` dan `/readyz` menjawab `{"ok":true}`
- [ ] `/api/admin/network` menampilkan alamat internetmu sendiri
- [ ] Kontak tampil sesuai isian dan halaman Dukung tetap tertutup
- [ ] Daftar akun, surelnya sampai, dan akun aktif
- [ ] Ajukan organisasi, setujui dengan akun lain, terbitkan, bagikan, periksa, cabut
- [ ] Bukti langsung dijawab dari HP sungguhan, termasuk iPhone
- [ ] Cadangan pertama dibuat dan dicoba dipulihkan
- [ ] Jejak audit diperiksa dengan `audit:verify`

## Sebelum menerbitkan ijazah sungguhan

- [ ] Audit keamanan independen
- [ ] Tinjauan hukum, termasuk UU PDP
- [ ] Kunci penerbit di KMS atau HSM
- [ ] Hosting yang tidak tidur, dengan cadangan otomatis
