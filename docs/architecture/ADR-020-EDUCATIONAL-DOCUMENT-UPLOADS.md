# ADR-020: Unggah ijazah dan transkrip nilai

| | |
|---|---|
| Status | **Diusulkan**, menunggu persetujuan pemilik project |
| Tanggal | 2 Januari 2027 |
| Keputusan | Tetap memakai kredensial terstruktur (Opsi A). Opsi C hanya dibuka setelah semua [gerbang](#gerbang-sebelum-opsi-c-dibangun) di bawah terpenuhi |
| Keadaan sekarang | **Tidak ada fitur unggah**, baik di produksi maupun di kode. Tidak ada tombol yang mengesankan sebaliknya |

## Pertanyaannya

Perlukah VerityChain menerima berkas ijazah dan transkrip nilai untuk membantu membuat atau memeriksa kredensial digital?

Yang membuat pemeriksaan di VerityChain bisa dipercaya adalah **tanda tangan penerbit**, bukan gambar dokumennya. Pindaian ijazah tidak membuktikan apa pun secara kriptografis: siapa pun bisa mengunggah pindaian yang sudah disunting. Jadi unggahan paling jauh berguna sebagai bahan pemeriksaan manusia di dalam lembaga, dan tidak pernah menjadi bukti bagi pemeriksa.

## Tiga pilihan

| | A. Data terstruktur saja | B. Penyimpanan dokumen pendukung | C. Gabungan |
|---|---|---|---|
| Cara kerja | Penerbit mengisi klaim, lalu menandatangani | Berkas diunggah dan disimpan tertutup | A sebagai inti. Lampiran opsional untuk penerbit tertentu |
| Nilai untuk pemeriksa | Penuh | Tidak bertambah | Sama dengan A |
| Nilai untuk penerbit | Cukup kalau data akademiknya sudah ada di sistem lembaga | Membantu alur yang masih memakai kertas | Seperti B, hanya untuk yang membutuhkan |
| Data pribadi yang disimpan | Hanya klaim yang dipilih | Seluruh isi dokumen, sering termasuk nomor identitas, tempat dan tanggal lahir, foto, dan tanda tangan pejabat | Seperti B, tetapi lebih sedikit dan lebih singkat |
| Akibat kalau bocor | Terbatas pada klaim di templat | Berat: cukup untuk memalsukan identitas atau dokumen | Berat, untuk jumlah orang yang lebih kecil |
| Infrastruktur baru | Tidak ada | Penyimpanan objek, pemindai malware, ruang karantina, cadangan, pekerjaan penghapusan | Sama dengan B |
| Kerumitan operasional | Rendah, sudah berjalan | Tinggi, perlu orang yang siaga | Tinggi, tetapi bisa bertahap |
| Cocok untuk beta sekarang | **Ya** | Tidak | Belum |

## Rekomendasi

**Opsi A untuk sekarang.** Alasannya:

1. Nilai bagi pemeriksa tidak bertambah dengan menyimpan berkas.
2. Project ini belum punya audit independen, tinjauan hukum, kunci di KMS, maupun tim yang menanggapi insiden. Mengumpulkan dokumen identitas sebelum itu semua ada berarti menambah risiko orang lain tanpa perlindungan yang sepadan.
3. Hosting sekarang tidak cocok. Isi permintaan di Vercel dibatasi 4,5 MB, berkas lokalnya hilang saat server berhenti, dan database Neon gratis hanya 1 GB.
4. Belum ada satu pun lembaga yang menyatakan membutuhkannya.

**Opsi C menjadi arah berikutnya**, kalau ada lembaga terverifikasi yang alurnya memang mewajibkan lampiran. Opsi B sendirian tidak disarankan: menjadikan berkas sebagai pusat produk justru melemahkan gagasan dasarnya, yaitu membuktikan tanpa menyerahkan semuanya.

Langkah yang lebih berguna lebih dulu adalah **templat ijazah dan transkrip terstruktur**, yang isinya akan disusun bersama pemilik project.

## Risiko

### Keamanan

| Risiko | Pengendali yang wajib ada sebelum unggah dibuka |
|---|---|
| Berkas berisi malware atau memicu celah pembaca PDF | Karantina dulu, pindai, lalu tulis ulang menjadi PDF atau gambar polos. Berkas asli tidak pernah dibuka di server aplikasi |
| Jenis berkas dipalsukan | Periksa isi berkas di server, bukan nama atau `Content-Type`. Hanya PDF, JPEG, dan PNG |
| Kehabisan ruang atau biaya | Batas 10 MB per berkas, batas jumlah per kredensial, dan kuota per organisasi |
| Lembaga lain ikut melihat | Cek organisasi di setiap permintaan, dijawab 404, sama seperti rute yang sudah ada |
| Alamat berkas tersebar | Penyimpanan tertutup, nama acak, dan tautan bertanda tangan yang berlaku paling lama 60 detik |
| Unggahan dari situs lain | Pemeriksaan `Origin` yang sudah ada, ditambah alamat unggah sekali pakai |
| Kunci penyimpanan bocor | Enkripsi amplop dengan kunci data per berkas, dan kunci induk di KMS |
| Orang dalam menyalahgunakan akses | Alasan wajib diisi, setiap pembukaan tercatat di jejak audit, dan pemiliknya bisa melihat catatannya |

### Privasi

- **Lebih dari yang perlu.** Ijazah dan transkrip memuat banyak data yang tidak pernah ditanyakan pemeriksa.
- **Data orang lain.** Nama dan tanda tangan pejabat ikut tersimpan.
- **Anak di bawah umur.** Sebagian pemilik dokumen sekolah masih anak-anak, sehingga perlu persetujuan wali.
- **Aturan.** UU 27/2022 tentang Pelindungan Data Pribadi berlaku, termasuk dasar pemrosesan, hak menghapus, dan kewajiban memberi tahu saat terjadi kebocoran. Rinciannya harus ditinjau ahli hukum. Dokumen ini bukan nasihat hukum.

### Sidik dokumen tidak otomatis anonim

Sidik (hash) sebuah ijazah tetap menunjuk ke satu orang. Siapa pun yang punya salinan berkasnya bisa menghitung sidik yang sama, lalu memastikan bahwa orang itu terdaftar. Karena itu sidik dokumen **tidak boleh** masuk ke log terbuka, blockchain, atau jawaban publik. Kalau kelak diperlukan, pakai komitmen dengan garam acak yang disimpan tertutup.

## Yang tidak akan pernah dilakukan

Dokumen asli, potongannya, atau sidiknya tidak akan muncul di halaman verifikasi, API publik, log Merkle, transaksi blockchain, surel, log server, penyimpanan publik, atau mesin pencari. Dokumen juga tidak disimpan di berkas sementara Vercel maupun langsung di PostgreSQL.

## Rancangan kalau Opsi C dibuka

```mermaid
flowchart LR
  P["Petugas penerbit"] -->|"minta izin unggah"| S["Server VerityChain"]
  S -->|"alamat sekali pakai"| P
  P -->|"berkas"| K["Karantina, tertutup"]
  K --> M["Pemindai dan penulis ulang"]
  M -->|"bersih"| O["Penyimpanan terenkripsi"]
  M -->|"berbahaya"| X["Dihapus dan dicatat"]
  S -->|"metadata dan jejak audit"| D["PostgreSQL"]
  P -->|"tautan 60 detik"| O
  S --> C["Kredensial terstruktur"] --> V["Verifikasi publik"]
```

Tidak ada garis dari penyimpanan dokumen ke verifikasi publik. Itu disengaja.

### Siapa boleh apa

| Peran | Mengunggah | Membuka | Menghapus |
|---|---|---|---|
| Petugas penerbit | ya, untuk kredensial organisasinya | ya, dengan alasan | tidak |
| Admin organisasi | ya | ya, dengan alasan | ya |
| Auditor organisasi | tidak | hanya daftar dan catatan aksesnya | tidak |
| Pemegang | tidak | berkas tentang dirinya | meminta penghapusan |
| Pengelola platform | tidak | **tidak** | hanya lewat prosedur insiden |
| Pemeriksa dan umum | tidak | **tidak** | tidak |

### Masa simpan

| Keadaan | Disimpan |
|---|---|
| Unggahan yang tidak selesai atau tidak terpakai | 24 jam |
| Setelah kredensial terbit | 30 hari, bisa dipersingkat organisasi |
| Setelah kredensial dicabut atau ditolak | 30 hari |
| Ditahan karena kewajiban hukum | sesuai dasar tertulis, dengan tanggal berakhir |

### Penghapusan

1. Persetujuan dicabut, diminta pemegang, atau masa simpan habis.
2. Kunci data berkas itu dihapus, sehingga isinya langsung tidak terbaca, termasuk di cadangan.
3. Berkasnya dihapus dari penyimpanan pada hari yang sama.
4. Yang tersisa hanya catatan bahwa berkas itu pernah ada dan kapan dihapus, tanpa nama berkas dan isinya.

Kredensial yang sudah terbit tidak terpengaruh, karena tanda tangannya tidak bergantung pada berkas.

### Cadangan dan ekspor

Cadangan penyimpanan dokumen terpisah dari cadangan database, terenkripsi, dan pemulihannya diuji. Ekspor data pemegang menyertakan berkas tentang dirinya, setelah kata sandi dikonfirmasi lagi.

## Infrastruktur yang dibutuhkan

| Bagian | Untuk apa | Paket gratis cukup? |
|---|---|---|
| Penyimpanan objek tertutup dengan enkripsi dan aturan hapus otomatis | Karantina dan berkas bersih | Untuk uji ya, untuk umum tidak |
| Pemindai malware di lingkungan terpisah | Setiap berkas | Tidak, perlu mesin yang menyala |
| KMS atau HSM | Kunci induk | Biasanya tidak |
| Pemantauan dan orang yang siaga | Insiden | Tidak |

Perkiraan kerumitan: dari satu server dan satu database menjadi sedikitnya empat layanan dengan kewajiban operasional sendiri.

## Gerbang sebelum Opsi C dibangun

Semua harus terpenuhi, berurutan:

1. **Kebutuhan nyata.** Sedikitnya satu lembaga terverifikasi menjelaskan secara tertulis kenapa data terstruktur tidak cukup.
2. **Hukum.** Tinjauan pelindungan data, pemberitahuan privasi, perjanjian dengan lembaga, dan alur persetujuan.
3. **Fondasi.** Audit keamanan independen, kunci di KMS, autentikasi dua langkah untuk staf penerbit, dan hosting yang tidak tidur.
4. **Staging.** Alur lengkap dengan dokumen buatan, di lingkungan terpisah. Termasuk uji berkas berbahaya, uji lintas organisasi, dan uji penghapusan sampai ke cadangan.
5. **Uji coba terbatas.** Satu lembaga, kuota kecil, dan tanggal berakhir.
6. **Keputusan baru.** ADR ini ditinjau ulang sebelum dibuka lebih luas.

## Akibat keputusan ini

- Halaman Beranda menjawab terus terang bahwa unggah ijazah belum ada.
- Tidak ada migrasi, rute, atau layanan baru.
- Lembaga yang mewajibkan lampiran belum bisa dilayani. Itu diterima untuk masa beta.
