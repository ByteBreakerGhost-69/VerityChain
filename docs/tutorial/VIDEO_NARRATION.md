# Naskah narasi

Teks yang diucapkan di [video](https://cdn.jsdelivr.net/gh/ByteBreakerGhost-69/VerityChain@8ee9a94/docs/tutorial/veritychain-tutorial-ringan.mp4), sesuai urutan. Versi dengan waktu ada di [veritychain-tutorial.srt](veritychain-tutorial.srt).

## 1. Pembuka (00:00)

Halo. Di video ini kita mengambil project VerityChain dari GitHub, menjalankannya di komputer sendiri, mencoba fiturnya, lalu mengujinya sampai selesai.

VerityChain adalah platform kredensial digital. Lembaga menerbitkan sertifikat, pemiliknya memilih bagian mana yang diperlihatkan, dan siapa pun bisa memeriksa keasliannya.

Setiap perintah akan dijelaskan sebelum dijalankan. Kalau ada yang ditolak atau belum bisa dilakukan, kita lihat alasannya bersama.

## 2. Mengenal repository di GitHub (00:33)

Ini halaman VerityChain di GitHub. Halaman seperti ini disebut repository, yaitu tempat menyimpan semua file project beserta riwayat perubahannya.

Di bagian bawah ada README, yang berisi penjelasan singkat dan cara menjalankan project. Biasakan membacanya lebih dulu.

## 3. Struktur, branch, dan commit (00:54)

Sekarang lihat foldernya. Folder web berisi tampilan. Folder server berisi backend, yang menyimpan data dan menjalankan aturan. Folder contracts berisi smart contract.

Folder e2e berisi pengujian otomatis lewat browser, folder docs berisi dokumentasi, dan PRD Bundle berisi rancangan produknya.

Tulisan main ini adalah nama branch, yaitu jalur kerja. Project ini memakai satu jalur utama.

Ini daftar commit. Satu commit adalah satu catatan perubahan, jadi kita bisa tahu apa yang berubah dan kapan.

Kalau satu commit dibuka, warna hijau berarti baris yang ditambah, dan merah berarti baris yang dihapus.

## 4. Mengambil alamat source code (01:50)

Untuk menyalin project ke komputer, klik tombol Code, pilih HTTPS, lalu salin alamatnya.

## 5. Masuk ke Ubuntu WSL (01:59)

Sekarang kita ke terminal. Ini PowerShell di Windows. Perintah wsl dipakai untuk masuk ke Ubuntu.

Supaya layar lebih rapi, tulisan di depan kursor dipendekkan. Ini hanya tampilan, dan hilang setelah terminal ditutup.

Kita pastikan sudah berada di Ubuntu dengan membaca keterangan sistemnya.

## 6. Clone dan pemeriksaan Git (02:29)

Berikutnya, buat folder bernama belajar lalu masuk ke dalamnya. Mkdir artinya membuat folder, dan cd artinya berpindah folder.

Perintah git clone menyalin seluruh repository dari GitHub ke komputer.

Kita masuk ke folder project, lalu melihat lokasi dan isinya. Isinya sama dengan yang tadi terlihat di GitHub.

Git status memberi tahu apakah ada file yang berubah. Working tree clean artinya belum ada perubahan.

Lalu kita lihat branch dan lima commit terakhir. Tanda bintang menunjukkan branch yang sedang dipakai.

## 7. Memeriksa Node.js dan npm (03:30)

Project ini berjalan dengan Node.js, dan npm dipakai untuk memasang pustaka. Kita periksa versinya. Yang dibutuhkan adalah Node.js versi 24 atau lebih baru.

Daftar perintah dan pustaka ditulis di file package.json. Ini milik backend. Bagian scripts berisi perintah, dan dependencies berisi pustaka yang dibutuhkan.

## 8. Memasang dependency (04:06)

Sekarang pasang pustakanya. Npm ci memasang versi yang persis sama dengan catatan project. Prefix server artinya perintah ini untuk folder server.

Lanjut ke tampilan web.

Lalu smart contract.

Di sini npm melaporkan kerentanan. Jangan diabaikan, tetapi pahami asalnya. Ini berasal dari pustaka zod versi lama yang dibawa Hardhat, alat untuk membangun dan menguji kontrak. Alat ini tidak ikut ke server.

Perbaikan paksa dari npm akan menurunkan versi Hardhat dan merusak project, jadi tidak kita jalankan.

Terakhir, pustaka untuk pengujian browser.

## 9. Menjalankan backend (05:19)

Sekarang kita jalankan backend di tab terminal kedua. Databasenya dibuat otomatis, jadi tidak perlu memasang apa pun.

Server siap di port 8787. Port itu seperti nomor pintu. Terminal ini harus tetap terbuka.

Dari terminal lain, kita tanya apakah server benar-benar siap. Jawabannya, ok, true.

## 10. Menjalankan frontend (06:01)

Berikutnya frontend, di tab ketiga.

Alamatnya localhost, port 5173. Localhost artinya hanya ada di komputer ini, belum di internet.

## 11. Membuka VerityChain (06:14)

Kita buka alamat itu di browser. Inilah VerityChain, dan hantu kecil ini maskotnya.

Halaman depannya menjelaskan cara kerja, privasi, dan apa yang bisa serta tidak bisa dibuktikan. Nama di halaman ini hanya ilustrasi.

Ada dua gaya tampilan, Biasa dan Pixel. Isinya sama, hanya gayanya yang berbeda.

Tersedia juga tema gelap.

## 12. Membuat akun (06:54)

Kita akan memainkan tiga peran: admin lembaga, pengelola situs, dan Nara sebagai penerima sertifikat. Semua datanya contoh. Pertama, daftar sebagai admin.

Aplikasi meminta kita memeriksa kotak masuk. Di mode pengembangan, surel tidak dikirim ke internet, tetapi disimpan sebagai file di folder server, data, surel.

Surel itu berisi tautan rahasia sekali pakai, jadi langkah membukanya tidak diperlihatkan. Kalau kamu mengikuti, buka file terbaru di folder itu, klik tautannya, lalu masukkan kata sandi.

Akun sudah aktif dan dompetnya masih kosong. Dua akun lain dibuat dengan cara yang sama.

## 13. Mengajukan dan menyetujui organisasi (07:48)

Tidak semua orang boleh langsung menerbitkan sertifikat. Lembaga harus diajukan dan ditinjau dulu.

Statusnya sedang ditinjau. Peninjauan dilakukan pengelola situs, dan hak itu diberikan lewat terminal oleh pemilik server.

Perintahnya ditolak. Ini pengaman, bukan kerusakan. Database sedang dipakai server, dan dua program tidak boleh menulis bersamaan.

Jadi kita hentikan server dengan Control C, ulangi perintahnya, lalu nyalakan lagi servernya.

Sekarang sebagai pengelola, kita setujui lembaga tadi dan menuliskan alasannya.

Statusnya menjadi terverifikasi, dan kunci tanda tangannya dibuat otomatis. Pengelola tidak bisa melihat isi sertifikat siapa pun.

Di bagian blockchain tertulis belum dihubungkan. Itu benar, karena di mode ini aplikasi belum tersambung ke blockchain. Bagian itu kita uji nanti.

## 14. Membuat templat dan menerbitkan (09:27)

Kembali sebagai admin lembaga. Kita buat templat, yaitu bentuk sertifikatnya.

Ada nama lengkap, bidang keahlian, dan skor ujian. Skor ditandai sensitif supaya tertutup sejak awal.

Sekarang terbitkan. Kalau isiannya kosong, aplikasi menolak dan menunjukkan kolom yang salah.

Kita isi datanya, tinjau sekali lagi, lalu tanda tangani.

Sertifikat terbit dengan kode berawalan VC. Kode ini hanya menunjukkan status, bukan isinya.

## 15. Dompet dan berbagi sebagian (10:28)

Sekarang kita masuk sebagai Nara. Sertifikatnya sudah ada di dompet.

Nara ingin menunjukkan keahliannya kepada Pelabuhan Uji, tanpa membuka nama dan skornya. Kita pilih bagikan bukti, dan biarkan keduanya tertutup.

Hasilnya kode berawalan PR dan kode QR yang bisa dipindai.

## 16. Memeriksa kredensial (10:59)

Sekarang kita menjadi pemeriksa. Hasilnya, bukti cocok dan masih berlaku.

Bidang keahlian terlihat, tetapi nama dan skor tidak. Aplikasi memeriksa tanda tangan dan status, bukan siapa orang yang membawanya.

Kalau kodenya asal, hasilnya kode tidak ditemukan.

Nara juga bisa menarik akses kapan saja. Kode yang tadi terlihat sekarang tidak berlaku lagi.

## 17. Mencabut dan jejak audit (11:34)

Misalkan ada data yang keliru. Admin mencabut sertifikat dan menuliskan alasannya.

Saat kode sertifikat diperiksa lagi, hasilnya langsung berubah menjadi dicabut oleh penerbit.

Semua tindakan tercatat di jejak audit. Pelakunya ditulis dengan kode, dan isi sertifikat tidak masuk ke sini.

Templat khusus ijazah dan transkrip nilai belum dibuat. Saat ini bentuk sertifikat disusun bebas seperti tadi. Demonstrasi selesai, jadi kedua server kita hentikan.

## 18. Uji backend (12:22)

Mencoba dengan tangan saja tidak cukup. Sekarang komputer yang memeriksa. Pertama, cari kesalahan penulisan kode backend tanpa menjalankannya.

Berikutnya uji backend. Uji ini memakai database sementara, jadi data kita aman. Centang berarti lolos.

Uji terakhir memang lama, karena server sengaja dimatikan paksa untuk memastikan database tetap bisa dibuka.

Dua puluh sembilan uji lolos, dan tidak ada yang gagal.

## 19. Uji frontend (13:11)

Untuk frontend, perintah build memeriksa kode lalu membuat versi siap pakai. Bagian ini belum punya uji komponen terpisah, jadi perilakunya diuji lewat browser sebentar lagi.

## 20. Uji smart contract (13:33)

Sekarang smart contract, yaitu program kecil di blockchain. Kontrak ini hanya menyimpan ringkasan log yang disebut Merkle root. Tidak ada nama atau nilai yang masuk.

Kontraknya dibangun dulu. Saat pertama kali, kompilernya ikut diunduh.

Lalu diuji. Tulisan runs 256 artinya uji itu diulang 256 kali dengan angka acak.

Dua belas uji lolos. Di antaranya, hanya penulis resmi yang boleh mencatat, dan catatan lama tidak bisa ditimpa.

## 21. Uji blockchain lokal Hardhat (14:18)

Sekarang server dan kontrak diuji bersama. Blockchain yang dipakai adalah Hardhat, jaringan lokal yang hanya hidup di komputer ini. Tidak ada uang sungguhan dan tidak ada transaksi publik.

Uji ini juga meniru keadaan buruk, misalnya jaringan mati, transaksi macet, dan data di database diubah diam-diam.

Dua belas uji lolos. Tetapi ingat, ini blockchain lokal. Pemasangan di jaringan publik Base Sepolia belum dilakukan, karena ETH uji belum tersedia.

## 22. Automation testing di browser (14:59)

Terakhir, automation testing. Komputer membuka browser sendiri dan mengulang hampir semua yang tadi kita lakukan. Pertama, pastikan browser pengujinya terpasang.

Lalu jalankan ujinya. Uji ini memasang kontrak di Hardhat lokal, menyalakan server sementara, dan memainkan semua peran.

Bagian blockchain paling lama, karena pencatatan dilakukan berkala. Ujinya tidak macet.

Dua puluh tiga pemeriksaan lolos, dan tidak ada yang gagal.

Uji tadi juga menyimpan gambar layar. Ini riwayat sertifikat yang sudah tercatat di blockchain lokal.

## 23. Laporan akhir dan penutup (16:03)

Semua hasil dirangkum di laporan pengujian di GitHub. Di sini ada yang lolos, kesalahan yang pernah ditemukan, dan yang belum diuji.

Yang belum: pemasangan di jaringan publik, percobaan dengan MetaMask asli, dan audit keamanan oleh pihak lain. Jadi project ini belum siap dipakai umum.

Kita sudah mengambil project dari GitHub, menjalankannya, mencoba fiturnya, dan mengujinya. Selamat mencoba, dan terima kasih sudah menonton.
