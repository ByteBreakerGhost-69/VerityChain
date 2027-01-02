# Laporan audit menyeluruh

2 Januari 2027, branch `feat/audit-menyeluruh`. Titik awal: `1acadf1`.

**Kesimpulan:** layak untuk beta publik dengan data uji. **Belum layak** untuk ijazah atau data orang sungguhan, karena audit independen, tinjauan hukum, kunci di KMS, dan cadangan terjadwal belum ada.

Audit ini internal dan dibantu AI, bukan pengganti auditor luar. Branch ini belum dipasang ke situs publik.

## 1. Masalah yang ditemukan dan diperbaiki

Rincian dan risiko tersisanya ada di [daftar temuan](../security/ISSUE_REGISTER.md#audit-menyeluruh-branch-feataudit-menyeluruh), nomor A1 sampai A16.

| Tingkat | Temuan |
|---|---|
| Tinggi | Organisasi yang belum disetujui bisa mengirim surel dengan nama karangan dari alamat resmi |
| Tinggi | Tidak ada faktor kedua untuk akun yang bisa menerbitkan |
| Tinggi | Sesi yang dicuri bisa menerbitkan tanpa kata sandi |
| Tinggi | Kode pemulihan langsung hilang. Cacat di kode baru, ketahuan sebelum digabung |
| Sedang | Kotak masuk orang bisa dibanjiri lewat pendaftaran |
| Sedang | Perubahan keamanan akun tidak diberitahukan |
| Sedang | Hak atas data pribadi, kebijakan privasi, dan catatan persetujuan belum ada |
| Sedang | Image Docker membawa `npm` dengan celah yang sudah diketahui. Tidak dipakai saat berjalan, sekarang dibuang |
| Sedang | QR baru bisa dipindai setelah sekitar 2 detik, lebih lama untuk kode panjang |
| Sedang | CI tanpa lint, pemindaian image, dan SBOM |
| Rendah | Masa berlaku melompat di akhir bulan, batas laju kurang, surel gagal tidak terlihat, API tanpa dokumentasi, PRD tanpa status |

## 2. Yang selesai dan yang tertunda

| Bidang | Selesai | Tertunda |
|---|---|---|
| Akun | daftar, konfirmasi, lupa sandi, dua langkah, kelola perangkat, unduh dan hapus data | ganti surel, passkey, SSO |
| Penerbit | pengajuan, peninjauan, templat, terbit, tangguhkan, cabut, ganti kunci, anggota | persetujuan dua orang, perpanjangan, webhook, templat ijazah dan transkrip |
| Pemegang | dompet, berbagi sebagian, bukti langsung, kirim ke dompet lain | pengingat masa berlaku |
| Interoperabilitas | SD-JWT VC, Key Binding, daftar status, Type Metadata, OpenID4VCI | OpenID4VP, uji dengan dompet sungguhan |
| Blockchain | kontrak, pencatatan, pemulihan reorganisasi, semuanya di rantai lokal | jaringan uji **BLOCKED** tanpa ETH uji, multisig, audit kontrak |
| Operasi | cadangan, pemulihan, panduan insiden, keadaan server | jadwal cadangan, metrik, peringatan otomatis |

**VerityChain belum terdesentralisasi.** Penerbitan, status, dan kunci dijalankan satu server. Rantai publik nantinya hanya membuat log lebih sulit ditulis ulang.

Dari [120 PRD](../PRD_TRACEABILITY.md): 68 selesai, 35 sebagian, 7 belum dibuat, 8 sengaja tidak dibuat, 2 terhalang.

## 3. Hasil uji

| Kelompok | Sebelum | Sesudah | Gagal |
|---|---:|---:|---:|
| Backend | 59 | 74 | 0 |
| Server dengan rantai lokal | 12 | 12 | 0 |
| Smart contract | 15 | 16 | 0 |
| Penjaga jaringan utama | 1 | 1 | 0 |
| Seluruh alur di browser | 48 | 56 | 0 |
| Kalimat dalam tiga bahasa | 810 | 923 | 0 |
| Kerentanan npm yang diketahui | 0 | 0 | |
| Lint | tidak ada | bersih | 0 |
| Alamat API yang cocok dengan OpenAPI | tidak ada | 66 dari 66 | 0 |

Uji yang sama, ditambah PostgreSQL 18, pemulihan cadangan, Docker, Slither, pemindaian image, dan pencarian rahasia, dijalankan di [CI](https://github.com/ByteBreakerGhost-69/VerityChain/actions/workflows/ci.yml?query=branch%3Afeat%2Faudit-menyeluruh).

Uji penting yang baru, di `server/test/aman.test.ts` dan `kontrak-api.test.ts`:

- Pustaka dompet buatan pihak lain menerima kredensial kami dari awal sampai akhir.
- TOTP cocok dengan vektor resmi RFC 6238. Dua permintaan serentak dengan kode yang sama: hanya satu yang masuk.
- Setiap alamat API yang butuh akun menolak tamu.
- Kode QR dibaca dari tangkapan layar, seperti kamera HP.

## 4. Audit keamanan dan risiko tersisa

Dibaca seluruhnya: kode server, skema database, kontrak, dan berkas pemasangan. Antarmuka dibaca pada bagian akun, dompet, dan pengelolaan, sisanya lewat uji browser. Isolasi antarorganisasi, pemeriksaan asal, penyegelan data, tanda tangan, dan log Merkle sudah benar dan tidak diubah.

Yang masih berisiko:

1. Server yang dikuasai penuh bisa menandatangani atas nama semua penerbit ([rancangan KMS](../architecture/ADR-021-KUNCI-KMS-HSM.md)).
2. Dua langkah belum diwajibkan, jadi admin yang tidak mengaktifkannya tetap hanya dijaga kata sandi.
3. Kode `PR-` bisa diteruskan. Untuk keperluan penting, pakai bukti langsung.
4. Nama dan surel akun terbaca kalau database bocor.
5. Pengembangnya satu orang, jadi belum ada peninjau kedua.

## 5. Kesiapan

| Tujuan | Status |
|---|---|
| Beta publik dengan data uji | **Siap** setelah branch ini digabung |
| Percobaan dengan satu lembaga | **Belum**: tinjauan hukum, perjanjian data, cadangan harian |
| Ijazah sungguhan | **Belum**: semua di atas, audit independen, KMS, hosting berbayar |
| Blockchain publik | **BLOCKED**: ETH uji belum tersedia |

## 6. Yang membutuhkan pemilik

1. Menyetujui penggabungan. Ini memasang versi baru dan menjalankan migrasi `005`, yang hanya menambah kolom dan tabel. Pengguna lama akan diminta menyetujui ketentuan.
2. Mengaktifkan verifikasi dua langkah di akun pengelola dan admin.
3. Meminta ahli hukum memeriksa [kepatuhan PDP](../legal/KEPATUHAN_PDP.md), kebijakan privasi, dan ketentuan.
4. Di GitHub: nyalakan laporan celah pribadi, CodeQL, dan perlindungan branch `main`.
5. Menyimpan salinan kunci dan cadangan di tempat kedua.
6. Memilih lisensi dan surel khusus keamanan.

## 7. Prioritas berikutnya

| | Pekerjaan |
|---|---|
| **P0** | Cadangan harian otomatis. Uji bukti langsung dari HP di situs publik. Dua langkah untuk pengelola. Tinjauan hukum |
| **P1** | Mewajibkan dua langkah bagi pengurus organisasi. KMS tahap 1. Persetujuan dua orang. Templat ijazah dan transkrip. Uji OpenID4VCI dengan dompet sungguhan. Peringatan otomatis |
| **P2** | OpenID4VP. Passkey. Ganti surel. Webhook. Perbandingan gambar otomatis. Uji beban. Pemasangan di jaringan uji |
