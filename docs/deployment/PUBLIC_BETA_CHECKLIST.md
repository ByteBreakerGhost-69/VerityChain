# Daftar periksa beta publik

Situs dan pendaftaran sudah terbuka. Alur terbit sampai cabut sudah diperiksa di sana, lihat [uji asap](../testing/SMOKE_TEST.md).

## Sebelum dipasang

- [ ] `main` sudah berisi perubahan ini dan CI hijau
- [x] Alamat akhir sudah ditentukan: `https://verity-chain.vercel.app`
- [x] Database dibuat di Neon, Singapore
- [x] Variabel yang bukan rahasia dan kontak diisi di Vercel
- [x] `MASTER_KEYS` dan `INDEX_KEY` dimasukkan pemiliknya di Vercel
- [ ] Kunci disimpan di dua tempat, terpisah dari database
- [x] Alamat pengirim Brevo terverifikasi
- [ ] Surel untuk laporan keamanan diisi
- [ ] Lisensi diputuskan
- [x] Kebijakan privasi dan ketentuan layanan ditulis
- [ ] Keduanya ditinjau ahli hukum, lihat [kepatuhan PDP](../legal/KEPATUHAN_PDP.md)
- [ ] Laporan celah pribadi diaktifkan di pengaturan keamanan GitHub

## Setelah dipasang

- [x] `/healthz` dan `/readyz` menjawab `{"ok":true}`
- [ ] `/api/admin/network` menampilkan alamat internetmu sendiri
- [x] Kontak tampil sesuai isian dan halaman Dukung tetap tertutup
- [x] Daftar akun, surelnya sampai, dan akun aktif
- [x] Ajukan organisasi, setujui dengan akun lain, terbitkan, bagikan, periksa, cabut
- [x] Lupa kata sandi dan undangan anggota
- [ ] Pengelola dan admin penerbit mengaktifkan verifikasi dua langkah
- [ ] Bukti langsung dijawab dari HP sungguhan, termasuk iPhone
- [x] Cadangan pertama dibuat dan dicoba dipulihkan. Skrip jadwal hariannya sudah ada, tinggal dipasang pemilik
- [x] Jejak audit diperiksa dengan `audit:verify`

## Sebelum menerbitkan ijazah sungguhan

- [ ] Audit keamanan independen
- [ ] Tinjauan hukum, termasuk UU PDP
- [ ] Kunci penerbit di KMS atau HSM
- [ ] Hosting yang tidak tidur, dengan cadangan otomatis
