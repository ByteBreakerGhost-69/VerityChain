# Naskah suara: Bahasa Indonesia

[Video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@e8c156bc5ea5/veritychain-tutorial-id.mp4) · 16:57

Videonya belum bersuara. Naskah ini untuk pengisi suara: tiap kalimat punya waktu mulai dan batas lamanya.

- **Mulai** adalah menit dan detik saat kalimat harus mulai diucapkan.
- **Paling lama** adalah jumlah detik sebelum kalimat berikutnya. Selesai lebih cepat tidak apa-apa.
- Cara termudah: rekam satu berkas per nomor, misalnya `01.m4a`, `02.m4a`. Letak waktunya bisa diatur belakangan.
- Rekam di ruangan sunyi, jarak mulut ke mikrofon sekitar satu jengkal, dengan volume yang sama dari awal sampai akhir.

## 1. Pembuka (00:00)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 01 | 00:00.4 | 12.6 detik | Halo. Di video ini kita mengambil project VerityChain dari GitHub, menjalankannya di komputer sendiri, mencoba fiturnya, lalu mengujinya sampai selesai. |
| 02 | 00:13.3 | 13.9 detik | VerityChain adalah platform kredensial digital. Lembaga menerbitkan sertifikat, pemiliknya memilih bagian mana yang diperlihatkan, dan siapa pun bisa memeriksa keasliannya. |
| 03 | 00:27.6 | 11.4 detik | Setiap perintah akan dijelaskan sebelum dijalankan. Kalau ada yang ditolak atau belum bisa dilakukan, kita lihat alasannya bersama. |

## 2. Mengenal repository di GitHub (00:39)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 04 | 00:39.3 | 4.4 detik | Bagian pertama, mengenal project di GitHub. |
| 05 | 00:44.0 | 11.8 detik | Ini halaman VerityChain di GitHub. Halaman seperti ini disebut repository, yaitu tempat menyimpan semua file project beserta riwayat perubahannya. |
| 06 | 00:56.2 | 11.2 detik | Di bagian bawah ada README, yang berisi penjelasan singkat dan cara menjalankan project. Biasakan membacanya lebih dulu. |

## 3. Struktur, branch, dan commit (01:07)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 07 | 01:07.7 | 13.7 detik | Sekarang lihat foldernya. Folder web berisi tampilan. Folder server berisi backend, yang menyimpan data dan menjalankan aturan. Folder contracts berisi smart contract. |
| 08 | 01:21.8 | 10.3 detik | Folder e2e berisi pengujian otomatis lewat browser, folder docs berisi dokumentasi, dan PRD Bundle berisi rancangan produknya. |
| 09 | 01:32.5 | 9.7 detik | Tulisan main ini adalah nama branch, yaitu jalur kerja. Project ini memakai satu jalur utama. |
| 10 | 01:42.5 | 11.4 detik | Ini daftar commit. Satu commit adalah satu catatan perubahan, jadi kita bisa tahu apa yang berubah dan kapan. |
| 11 | 01:54.2 | 9.2 detik | Kalau satu commit dibuka, warna hijau berarti baris yang ditambah, dan merah berarti baris yang dihapus. |

## 4. Mengambil alamat source code (02:03)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 12 | 02:03.8 | 8.9 detik | Untuk menyalin project ke komputer, klik tombol Code, pilih HTTPS, lalu salin alamatnya. |

## 5. Masuk ke Ubuntu WSL (02:12)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 13 | 02:13.1 | 4.4 detik | Bagian kedua, menyiapkan project di Ubuntu. |
| 14 | 02:17.8 | 10.1 detik | Sekarang kita ke terminal. Ini PowerShell di Windows. Perintah wsl dipakai untuk masuk ke Ubuntu. |
| 15 | 02:28.2 | 10.5 detik | Supaya layar lebih rapi, tulisan di depan kursor dipendekkan. Ini hanya tampilan, dan hilang setelah terminal ditutup. |
| 16 | 02:39.0 | 7.9 detik | Kita pastikan sudah berada di Ubuntu dengan membaca keterangan sistemnya. |

## 6. Clone dan pemeriksaan Git (02:46)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 17 | 02:47.3 | 11.1 detik | Berikutnya, buat folder bernama belajar lalu masuk ke dalamnya. Mkdir artinya membuat folder, dan cd artinya berpindah folder. |
| 18 | 02:58.7 | 16.0 detik | Perintah git clone menyalin repository dari GitHub ke komputer. Tambahan filter ini membuat unduhannya ringan, karena berkas versi lama baru diambil saat dibutuhkan. |
| 19 | 03:15.1 | 11.6 detik | Kita masuk ke folder project, lalu melihat lokasi dan isinya. Isinya sama dengan yang tadi terlihat di GitHub. |
| 20 | 03:27.1 | 9.8 detik | Git status memberi tahu apakah ada file yang berubah. Working tree clean artinya belum ada perubahan. |
| 21 | 03:37.2 | 12.3 detik | Lalu kita lihat branch dan lima commit terakhir. Tanda bintang menunjukkan branch yang sedang dipakai. |

## 7. Memeriksa Node.js dan npm (03:49)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 22 | 03:49.9 | 17.0 detik | Project ini berjalan dengan Node.js, dan npm dipakai untuk memasang pustaka. Kita periksa versinya. Yang dibutuhkan adalah Node.js versi 24 atau lebih baru. |
| 23 | 04:07.2 | 14.2 detik | Daftar perintah dan pustaka ditulis di file package.json. Ini milik backend. Bagian scripts berisi perintah, dan dependencies berisi pustaka yang dibutuhkan. |

## 8. Memasang dependency (04:21)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 24 | 04:21.8 | 16.4 detik | Sekarang pasang pustakanya. Npm ci memasang versi yang persis sama dengan catatan project. Prefix server artinya perintah ini untuk folder server. |
| 25 | 04:38.5 | 6.3 detik | Lanjut ke tampilan web. |
| 26 | 04:45.2 | 6.8 detik | Lalu smart contract. |
| 27 | 04:52.3 | 17.0 detik | Di sini npm melaporkan kerentanan. Jangan diabaikan, tetapi pahami asalnya. Ini berasal dari pustaka zod versi lama yang dibawa Hardhat, alat untuk membangun dan menguji kontrak. Alat ini tidak ikut ke server. |
| 28 | 05:09.7 | 8.9 detik | Perbaikan paksa dari npm akan menurunkan versi Hardhat dan merusak project, jadi tidak kita jalankan. |
| 29 | 05:18.9 | 6.7 detik | Terakhir, pustaka untuk pengujian browser. |

## 9. Menjalankan backend (05:25)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 30 | 05:26.0 | 4.1 detik | Bagian ketiga, menjalankan aplikasinya. |
| 31 | 05:30.4 | 13.9 detik | Sekarang kita jalankan backend di tab terminal kedua. Databasenya dibuat otomatis, jadi tidak perlu memasang apa pun. |
| 32 | 05:44.6 | 9.9 detik | Server siap di port 8787. Port itu seperti nomor pintu. Terminal ini harus tetap terbuka. |
| 33 | 05:54.9 | 8.1 detik | Dari terminal lain, kita tanya apakah server benar-benar siap. Jawabannya, ok, true. |

## 10. Menjalankan frontend (06:03)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 34 | 06:03.4 | 4.3 detik | Berikutnya frontend, di tab ketiga. |
| 35 | 06:08.1 | 8.2 detik | Alamatnya localhost, port 5173. Localhost artinya hanya ada di komputer ini, belum di internet. |

## 11. Membuka VerityChain (06:16)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 36 | 06:16.6 | 7.1 detik | Kita buka alamat itu di browser. Inilah VerityChain, dan hantu kecil ini maskotnya. |
| 37 | 06:24.1 | 12.5 detik | Halaman depannya menjelaskan cara kerja, privasi, dan apa yang bisa serta tidak bisa dibuktikan. Nama di halaman ini hanya ilustrasi. |
| 38 | 06:37.0 | 8.0 detik | Ada dua gaya tampilan, Biasa dan Pixel. Isinya sama, hanya gayanya yang berbeda. |
| 39 | 06:45.4 | 13.7 detik | Tersedia juga tema gelap. Bahasanya mengikuti lokasi: Indonesia, Mandarin di Tiongkok, dan Inggris di tempat lain. |

## 12. Membuat akun admin (06:59)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 40 | 06:59.5 | 4.1 detik | Bagian keempat, mencoba semua fiturnya. |
| 41 | 07:03.9 | 18.8 detik | Kita akan memainkan tiga peran: admin lembaga, pengelola situs, dan Nara sebagai penerima sertifikat. Semua datanya contoh. Pertama, daftar sebagai admin. |
| 42 | 07:23.0 | 15.7 detik | Aplikasi meminta kita memeriksa kotak masuk. Di mode pengembangan, surel tidak dikirim ke internet, tetapi disimpan sebagai file di folder server. |
| 43 | 07:39.1 | 14.9 detik | Kita baca surel terbaru dari terminal. Isinya tautan konfirmasi dengan token sekali pakai. Tokennya sengaja ditutup, karena siapa pun yang memegangnya bisa mengaktifkan akun ini. |
| 44 | 07:54.4 | 10.2 detik | Saat tautannya dibuka, aplikasi meminta kata sandi sekali lagi. Setelah itu akun aktif, dan dompetnya masih kosong. |

## 13. Mengajukan organisasi (08:04)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 45 | 08:04.9 | 11.2 detik | Tidak semua orang boleh langsung menerbitkan sertifikat. Lembaga harus diajukan dan ditinjau dulu. |
| 46 | 08:16.4 | 10.0 detik | Statusnya sedang ditinjau. Peninjauan dilakukan pengelola situs, dan hak itu diberikan lewat terminal oleh pemilik server. |

## 14. Membuat akun pengelola (08:26)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 47 | 08:26.8 | 17.0 detik | Akun pengelola dibuat dengan langkah yang sama: daftar, buka tautan di surel, lalu aktifkan. |
| 48 | 08:44.1 | 11.0 detik | Perintahnya ditolak. Ini pengaman, bukan kerusakan. Database sedang dipakai server, dan dua program tidak boleh menulis bersamaan. |
| 49 | 08:55.5 | 23.6 detik | Jadi kita hentikan server dengan Control C, ulangi perintahnya, lalu nyalakan lagi servernya. |

## 15. Menyetujui organisasi (09:19)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 50 | 09:19.5 | 10.5 detik | Sekarang sebagai pengelola, kita setujui lembaga tadi dan menuliskan alasannya. |
| 51 | 09:30.3 | 10.6 detik | Statusnya menjadi terverifikasi, dan kunci tanda tangannya dibuat otomatis. Pengelola tidak bisa melihat isi sertifikat siapa pun. |
| 52 | 09:41.3 | 12.0 detik | Di bagian blockchain tertulis belum dihubungkan. Itu benar, karena di mode ini aplikasi belum tersambung ke blockchain. Bagian itu kita uji nanti. |

## 16. Membuat templat dan menerbitkan (09:53)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 53 | 09:53.6 | 7.4 detik | Kembali sebagai admin lembaga. Kita buat templat, yaitu bentuk sertifikatnya. |
| 54 | 10:01.4 | 10.5 detik | Ada nama lengkap, bidang keahlian, dan skor ujian. Skor ditandai sensitif supaya tertutup sejak awal. |
| 55 | 10:12.2 | 8.3 detik | Sekarang terbitkan. Kalau isiannya kosong, aplikasi menolak dan menunjukkan kolom yang salah. |
| 56 | 10:20.8 | 8.5 detik | Kita isi datanya, tinjau sekali lagi, lalu tanda tangani. |
| 57 | 10:29.7 | 8.3 detik | Sertifikat terbit dengan kode berawalan VC. Kode ini hanya menunjukkan status, bukan isinya. |

## 17. Dompet dan berbagi sebagian (10:38)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 58 | 10:38.3 | 12.3 detik | Sekarang giliran Nara. Ia mendaftar dengan surel yang dipakai admin saat menerbitkan, lalu membuka tautan konfirmasinya. |
| 59 | 10:51.0 | 8.0 detik | Begitu akunnya aktif, sertifikatnya langsung ada di dompet. |
| 60 | 10:59.4 | 13.4 detik | Nara ingin menunjukkan keahliannya kepada Pelabuhan Uji, tanpa membuka nama dan skornya. Kita pilih bagikan bukti, dan biarkan keduanya tertutup. |
| 61 | 11:13.2 | 5.2 detik | Hasilnya kode berawalan PR dan kode QR yang bisa dipindai. |

## 18. Memeriksa kredensial (11:18)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 62 | 11:18.7 | 6.4 detik | Sekarang kita menjadi pemeriksa. Hasilnya, bukti cocok dan masih berlaku. |
| 63 | 11:25.5 | 12.0 detik | Bidang keahlian terlihat, tetapi nama dan skor tidak. Aplikasi memeriksa tanda tangan dan status, bukan siapa orang yang membawanya. |
| 64 | 11:37.8 | 5.0 detik | Kalau kodenya asal, hasilnya kode tidak ditemukan. |
| 65 | 11:43.2 | 8.4 detik | Nara juga bisa menarik akses kapan saja. Kode yang tadi terlihat sekarang tidak berlaku lagi. |

## 19. Mencabut dan jejak audit (11:51)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 66 | 11:51.9 | 9.7 detik | Misalkan ada data yang keliru. Admin mencabut sertifikat dan menuliskan alasannya. |
| 67 | 12:01.9 | 8.4 detik | Saat kode sertifikat diperiksa lagi, hasilnya langsung berubah menjadi dicabut oleh penerbit. |
| 68 | 12:10.7 | 9.1 detik | Semua tindakan tercatat di jejak audit. Pelakunya ditulis dengan kode, dan isi sertifikat tidak masuk ke sini. |
| 69 | 12:20.2 | 16.1 detik | Templat khusus ijazah dan transkrip nilai belum dibuat. Saat ini bentuk sertifikat disusun bebas seperti tadi. Demonstrasi selesai, jadi kedua server kita hentikan. |

## 20. Uji backend (12:36)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 70 | 12:36.7 | 4.1 detik | Bagian kelima, menguji semuanya. |
| 71 | 12:41.2 | 14.2 detik | Mencoba dengan tangan saja tidak cukup. Sekarang komputer yang memeriksa. Pertama, cari kesalahan penulisan kode backend tanpa menjalankannya. |
| 72 | 12:55.7 | 8.8 detik | Berikutnya uji backend. Uji ini memakai database sementara, jadi data kita aman. Centang berarti lolos. |
| 73 | 13:04.9 | 14.9 detik | Uji terakhir memang lama, karena server sengaja dimatikan paksa untuk memastikan database tetap bisa dibuka. |
| 74 | 13:20.2 | 4.9 detik | Tiga puluh uji lolos, dan tidak ada yang gagal. |

## 21. Uji frontend (13:24)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 75 | 13:25.4 | 20.3 detik | Untuk frontend, perintah build memeriksa kode dan ketiga bahasa, lalu membuat versi siap pakai. Bagian ini belum punya uji komponen terpisah, jadi perilakunya diuji lewat browser sebentar lagi. |

## 22. Uji smart contract (13:45)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 76 | 13:46.1 | 13.4 detik | Sekarang smart contract, yaitu program kecil di blockchain. Kontrak ini hanya menyimpan ringkasan log yang disebut Merkle root. Tidak ada nama atau nilai yang masuk. |
| 77 | 13:59.8 | 8.1 detik | Kontraknya dibangun dulu. Saat pertama kali, kompilernya ikut diunduh. |
| 78 | 14:08.3 | 8.6 detik | Lalu diuji. Tulisan runs 256 artinya uji itu diulang 256 kali dengan angka acak. |
| 79 | 14:17.3 | 10.0 detik | Dua belas uji lolos. Di antaranya, hanya penulis resmi yang boleh mencatat, dan catatan lama tidak bisa ditimpa. |

## 23. Uji blockchain lokal Hardhat (14:27)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 80 | 14:27.7 | 15.1 detik | Sekarang server dan kontrak diuji bersama. Blockchain yang dipakai adalah Hardhat, jaringan lokal yang hanya hidup di komputer ini. Tidak ada uang sungguhan dan tidak ada transaksi publik. |
| 81 | 14:43.1 | 13.6 detik | Uji ini juga meniru keadaan buruk, misalnya jaringan mati, transaksi macet, dan data di database diubah diam-diam. |
| 82 | 14:57.0 | 12.8 detik | Dua belas uji lolos. Tetapi ingat, ini blockchain lokal. Pemasangan di jaringan publik Base Sepolia belum dilakukan, karena ETH uji belum tersedia. |

## 24. Automation testing di browser (15:09)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 83 | 15:10.2 | 15.1 detik | Terakhir, automation testing. Komputer membuka browser sendiri dan mengulang hampir semua yang tadi kita lakukan. Pertama, pastikan browser pengujinya terpasang. |
| 84 | 15:25.7 | 10.1 detik | Lalu jalankan ujinya. Uji ini memasang kontrak di Hardhat lokal, menyalakan server sementara, dan memainkan semua peran. |
| 85 | 15:36.1 | 23.4 detik | Bagian blockchain paling lama, karena pencatatan dilakukan berkala. Ujinya tidak macet. |
| 86 | 15:59.8 | 5.3 detik | Dua puluh delapan pemeriksaan lolos, dan tidak ada yang gagal. |
| 87 | 16:05.4 | 8.6 detik | Uji tadi juga menyimpan gambar layar. Ini riwayat sertifikat yang sudah tercatat di blockchain lokal. |

## 25. Laporan akhir dan penutup (16:14)

| No | Mulai | Paling lama | Kalimat |
|---|---|---|---|
| 88 | 16:14.4 | 3.6 detik | Bagian terakhir, membaca laporan. |
| 89 | 16:18.4 | 11.0 detik | Semua hasil dirangkum di laporan pengujian di GitHub. Di sini ada yang lolos, kesalahan yang pernah ditemukan, dan yang belum diuji. |
| 90 | 16:29.7 | 13.0 detik | Yang belum: pemasangan di jaringan publik, percobaan dengan MetaMask asli, dan audit keamanan oleh pihak lain. Jadi project ini belum siap dipakai umum. |
| 91 | 16:43.0 | 13.9 detik | Kita sudah mengambil project dari GitHub, menjalankannya, mencoba fiturnya, dan mengujinya. Selamat mencoba, dan terima kasih sudah menonton. |
