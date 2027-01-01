# Naskah narasi

Teks biasa dibacakan. Blok kode diketik **setelah** penjelasannya dibacakan. Baris [miring] adalah petunjuk, tidak dibaca. Nomor adegan sama dengan [VIDEO_SCENE_LIST.md](VIDEO_SCENE_LIST.md).

## 1. Pembuka

Halo. Di video ini kita akan mengambil project VerityChain dari GitHub, menjalankannya di komputer sendiri, mencoba fiturnya, lalu mengujinya sampai selesai.

VerityChain adalah platform kredensial digital. Lembaga bisa menerbitkan sertifikat, pemiliknya memilih bagian mana yang mau diperlihatkan, dan siapa pun bisa memeriksa keasliannya.

Kamu tidak perlu mahir. Setiap perintah akan saya jelaskan sebelum dijalankan. Kalau ada yang gagal, kita lihat bersama alasannya.

## 2. Repository di GitHub

Ini halaman project VerityChain di GitHub. Halaman seperti ini disebut repository, yaitu tempat menyimpan semua file project beserta riwayat perubahannya.

Di bagian bawah ada README. Isinya penjelasan singkat dan cara menjalankan project. Biasakan membaca README lebih dulu.

## 3. Struktur file, branch, dan commit

Mari lihat folder utamanya. Folder web berisi tampilan yang dilihat pengguna. Folder server berisi backend, yaitu bagian yang menyimpan data dan menjalankan aturan. Folder contracts berisi smart contract. Folder e2e berisi pengujian otomatis lewat browser. Folder docs berisi dokumentasi, dan PRD Bundle berisi rancangan produknya.

Tulisan main ini adalah nama branch. Branch itu jalur kerja. Project ini memakai satu jalur utama bernama main.

Sekarang kita buka Commits. Satu commit adalah satu catatan perubahan. Di sini terlihat apa yang diubah dan kapan. [Buka satu commit.] Warna hijau berarti baris ditambah, merah berarti dihapus.

## 4. Alamat source code

Untuk menyalin project ke komputer, klik tombol Code, pilih HTTPS, lalu salin alamatnya. Ada juga pilihan Download ZIP, tetapi kita pakai Git supaya riwayatnya ikut dan mudah diperbarui.

## 5. Ubuntu WSL

Sekarang buka Windows Terminal. Saya memakai Ubuntu di dalam Windows lewat WSL. Perintah pertama, wsl, untuk masuk ke Ubuntu.

```bash
wsl
```

Supaya layar lebih rapi, saya pendekkan tulisan di depan kursor. Ini hanya tampilan dan hilang setelah terminal ditutup.

```bash
PS1='\w$ '
```

Kita pastikan benar sudah di Ubuntu dengan membaca keterangan sistemnya.

```bash
cat /etc/os-release
```

## 6. Clone dan pemeriksaan Git

Kita buat folder bernama belajar, lalu masuk ke dalamnya. mkdir artinya membuat folder, cd artinya berpindah folder.

```bash
mkdir -p ~/belajar && cd ~/belajar
```

Berikutnya git clone. Perintah ini menyalin seluruh repository dari GitHub.

```bash
git clone https://github.com/ByteBreakerGhost-69/VerityChain.git
```

Masuk ke folder project, lalu pwd untuk melihat kita sedang ada di mana, dan ls untuk melihat isinya.

```bash
cd VerityChain
pwd
ls
```

Isinya sama dengan yang tadi kita lihat di GitHub. Sekarang git status, untuk mengetahui apakah ada file yang berubah.

```bash
git status
```

Working tree clean artinya belum ada perubahan. Lalu kita lihat branch dan lima commit terakhir.

```bash
git branch -a
git log --oneline -5
```

Tanda bintang menunjukkan branch yang sedang dipakai.

## 7. Node.js dan npm

Project ini berjalan dengan Node.js, dan npm dipakai untuk memasang pustaka. Kita periksa versinya. Project ini membutuhkan Node.js 24 atau lebih baru.

```bash
node --version
npm --version
```

Daftar pustaka dan perintah setiap bagian ditulis di file package.json. Kita lihat milik backend.

```bash
cat server/package.json
```

Bagian scripts adalah perintah yang bisa dijalankan. Bagian dependencies adalah pustaka yang dibutuhkan.

## 8. Memasang dependency

Dependency adalah kode buatan orang lain yang dipakai project ini. Kita memakai npm ci, yang memasang versi persis seperti yang tercatat. Tulisan prefix server artinya perintah dijalankan untuk folder server.

```bash
npm --prefix server ci
```

Lanjut tampilan web.

```bash
npm --prefix web ci
```

Lalu smart contract.

```bash
npm --prefix contracts ci
```

Di sini npm melaporkan tiga kerentanan tingkat tinggi. Jangan diabaikan, tetapi pahami dulu asalnya. Peringatan ini berasal dari zod versi lama yang dibawa Hardhat, alat untuk membangun dan menguji kontrak. Alat ini tidak ikut ke server. Perbaikan yang ditawarkan npm akan menurunkan Hardhat ke versi dua dan merusak project, jadi kita tidak menjalankan audit fix force. Backend dan web sendiri tidak memiliki kerentanan yang diketahui saat diperiksa.

[Kalau angka di layar berbeda, bacakan angka yang tampil.]

Terakhir, alat pengujian browser.

```bash
npm --prefix e2e ci
```

## 9. Menjalankan backend

Sekarang backend. Saya buka tab terminal baru, masuk ke folder yang sama, lalu menjalankan server dalam mode pengembangan. Databasenya dibuat otomatis, jadi tidak perlu memasang apa-apa.

```bash
cd ~/belajar/VerityChain
npm --prefix server run dev
```

Muncul tulisan server siap di port 8787. Port itu seperti nomor pintu. Terminal ini harus tetap terbuka.

Dari terminal lain, kita tanya apakah server benar-benar siap.

```bash
curl http://localhost:8787/readyz
```

Jawabannya ok true. Backend berjalan.

## 10. Menjalankan frontend

Buka satu tab lagi untuk tampilannya.

```bash
cd ~/belajar/VerityChain
npm --prefix web run dev
```

Alamatnya localhost port 5173. Localhost artinya hanya ada di komputer ini, belum di internet.

## 11. Membuka VerityChain

Kita buka alamat itu di browser. Inilah VerityChain. Hantu kecil ini maskotnya.

Ada dua gaya tampilan, Biasa dan Pixel. [Klik Pixel.] Isinya sama, hanya gayanya yang berbeda. Ada juga tema terang dan gelap, dan tombol untuk mengurangi animasi.

Nara dan Akademi Teluk Senja di halaman ini hanya ilustrasi. Setelah ini kita memakai data yang kita buat sendiri.

## 12. Membuat akun

Kita akan memainkan tiga peran: admin lembaga, pengelola situs, dan Nara sebagai penerima sertifikat. Semua data ini contoh.

Kita daftar sebagai admin lembaga. [Isi form, klik Buat akun.] Kita diminta memeriksa kotak masuk. Di mode pengembangan, surel tidak dikirim ke internet, tetapi disimpan sebagai file di komputer.

File itu berisi tautan rahasia sekali pakai. Karena itu rekaman saya jeda saat membukanya. Kalau kamu mengikuti, buka file terbaru di folder server, data, surel, lalu klik tautannya.

[JEDA REKAMAN. Ikuti langkah adegan 12, lalu lanjutkan.]

Ketiga akun sudah aktif. Dompet admin masih kosong, dan itu wajar.

## 13. Organisasi

Tidak semua orang boleh langsung menerbitkan sertifikat. Lembaga harus diajukan dan ditinjau dulu. [Ajukan organisasi.] Statusnya Sedang ditinjau.

Peninjauan dilakukan pengelola situs. Hak itu diberikan lewat terminal oleh pemilik server. Mari kita coba.

```bash
npm --prefix server run admin -- platform:grant pengelola@contoh.id
```

Perintahnya ditolak. Ini bukan kerusakan. Database sedang dipakai server, dan dua program tidak boleh menulis bersamaan. Jadi kita hentikan server dengan Control C, lalu ulangi.

```bash
npm --prefix server run admin -- platform:grant pengelola@contoh.id
```

Berhasil. Nyalakan lagi servernya.

```bash
npm --prefix server run dev
```

Sekarang sebagai pengelola, saya buka ruang Pengelolaan platform dan menyetujui lembaga tadi beserta alasannya. Statusnya menjadi Terverifikasi, dan kunci tanda tangannya dibuat otomatis. Pengelola tidak bisa melihat isi sertifikat siapa pun.

Di bagian Blockchain tertulis belum dihubungkan. Benar, di mode ini aplikasi belum tersambung ke blockchain. Bagian itu kita uji nanti.

## 14. Templat dan penerbitan

Kembali sebagai admin lembaga. Kita buat templat, yaitu bentuk sertifikatnya. Ada nama lengkap, bidang keahlian, dan skor ujian. Skor saya tandai sensitif, supaya tertutup sejak awal.

Sekarang terbitkan. Kalau isian dikosongkan, aplikasi menolak dan menunjukkan kolom yang salah. Kita isi datanya, tinjau sekali lagi, lalu tanda tangani.

Sertifikat terbit dengan kode berawalan VC. Kode ini hanya menunjukkan status, bukan isinya.

## 15. Dompet dan berbagi sebagian

Sekarang kita masuk sebagai Nara. Sertifikatnya sudah ada di dompet.

Di Riwayat terlihat sertifikat ditandatangani, lalu sidiknya dicatat di log. Sidik adalah kode pendek dari isi sertifikat. Kalau satu huruf berubah, sidiknya ikut berubah.

Nara ingin menunjukkan keahliannya ke Pelabuhan Uji tanpa membuka nama dan skor. Kita pilih Bagikan bukti dan biarkan keduanya tertutup. Hasilnya kode berawalan PR dan kode QR.

## 16. Memeriksa kredensial

Sekarang kita menjadi pemeriksa. Hasilnya: bukti cocok dan masih berlaku. Bidang keahlian terlihat, tetapi nama dan skor tidak.

Perhatikan juga yang tidak dijamin. Aplikasi memeriksa tanda tangan dan status, bukan siapa orang yang membawanya.

Kalau kodenya asal, hasilnya kode tidak ditemukan. Terakhir, Nara bisa menarik akses kapan saja, dan kode tadi langsung tidak berlaku.

## 17. Mencabut dan jejak audit

Misalkan ada data yang keliru. Admin mencabut sertifikat dan menuliskan alasannya. Saat kode VC diperiksa lagi, hasilnya langsung berubah menjadi dicabut oleh penerbit.

Semua tindakan tercatat di Jejak audit. Pelakunya ditulis dengan kode, dan isi sertifikat tidak masuk ke sini.

Isi khusus untuk ijazah dan transkrip nilai belum dibuat. Saat ini templatnya bisa disusun bebas seperti tadi.

Demonstrasi selesai. Kita hentikan kedua server dengan Control C.

## 18. Uji backend

Mencoba dengan tangan saja tidak cukup. Sekarang komputer yang memeriksa. Pertama, pemeriksaan tipe, yaitu mencari kesalahan penulisan kode tanpa menjalankannya.

```bash
npm --prefix server run check
```

Tidak ada pesan kesalahan berarti lolos. Berikutnya uji backend. Uji ini memakai database sementara, jadi data kita aman.

```bash
npm --prefix server test
```

Centang berarti lolos. Uji terakhir memang lama, karena server sengaja dimatikan paksa untuk memastikan database tetap bisa dibuka.

Kita lihat ringkasannya. Pass adalah yang lolos, fail yang gagal. [Bacakan angka di layar. Saat disiapkan: 29 lolos, 0 gagal.]

## 19. Uji frontend

Untuk tampilan, langkah pertama adalah memeriksa tipe dan membangun versi siap pakai. Perintah build melakukan keduanya.

```bash
npm --prefix web run build
```

Tulisan built berarti berhasil. Bagian web belum punya uji komponen terpisah. Perilakunya kita uji lewat browser sungguhan sebentar lagi.

## 20. Uji smart contract

Smart contract adalah program kecil di blockchain. Kontrak VerityChain hanya menyimpan ringkasan log, yang disebut Merkle root. Tidak ada nama atau nilai yang masuk.

Kita bangun dulu kontraknya. Saat pertama kali, kompilernya diunduh.

```bash
npm --prefix contracts run build
```

Lalu kita uji.

```bash
npm --prefix contracts test
```

Tulisan runs 256 artinya uji itu diulang 256 kali dengan angka acak. Yang diperiksa antara lain: hanya penulis resmi yang boleh mencatat, catatan lama tidak bisa ditimpa, dan kontrak menolak kiriman dana. [Bacakan hasilnya. Saat disiapkan: 12 lolos.]

## 21. Uji blockchain lokal

Sekarang server dan kontrak diuji bersama. Ini penting: blockchain yang dipakai adalah Hardhat, jaringan tiruan yang hidup di komputer ini saja. Tidak ada uang sungguhan, dan tidak ada transaksi ke jaringan publik.

```bash
npm --prefix server run test:chain
```

Uji ini juga meniru keadaan buruk: jaringan mati, transaksi macet, dan data di database diubah diam-diam. Semuanya harus ditangani dengan benar. [Bacakan hasilnya. Saat disiapkan: 12 lolos.]

Lalu apakah kontraknya sudah ada di jaringan publik? Belum. Pemasangan di Base Sepolia masih tertahan karena ETH uji belum tersedia. Jadi yang kita buktikan di video ini adalah blockchain lokal, bukan deployment publik.

## 22. Automation testing

Ini bagian yang paling menarik. Komputer akan membuka browser dan mengulang hampir semua yang tadi kita lakukan dengan tangan. Pertama, unduh browser khusus pengujian.

```bash
npm --prefix e2e run browser
```

Lalu jalankan ujinya dengan jendela terlihat. Jangan sentuh jendelanya. Uji ini memasang kontrak di Hardhat lokal, menyalakan server sementara, lalu memainkan semua peran.

```bash
npm --prefix e2e run test:tampil
```

Lihat, akun dibuat, lembaga disetujui, sertifikat terbit, lalu dibagikan. Setelah itu uji menunggu catatan blockchain. Bagian ini bisa memakan waktu lebih dari satu menit karena pencatatan dan tampilan diperbarui berkala. Uji belum macet.

Di sini riwayatnya memuat sidik tercatat di blockchain. Keterangan di aplikasi menyebut kontrak publik, tetapi di uji ini kontraknya ada di rantai lokal.

Terakhir, sertifikat dicabut, tampilan diperiksa di beberapa ukuran layar, dan server sengaja dimatikan. Hasilnya harus belum bisa dipastikan, bukan palsu. [Bacakan hasilnya. Saat disiapkan: 23 lolos, 0 gagal.]

## 23. Laporan akhir dan penutup

Semua hasil dirangkum di Test Report. Di sini ada yang lolos, kesalahan yang ditemukan, dan yang belum diuji.

Uji otomatis ini sudah terbukti berguna. Saat disiapkan, ia menemukan halaman yang tidak sesuai alamatnya kalau pengguna berpindah terlalu cepat. Kesalahan itu sudah diperbaiki, dan sekarang selalu ikut diuji.

Yang belum: pemasangan di jaringan publik, percobaan dengan MetaMask asli, dan audit keamanan oleh pihak lain. Jadi project ini belum siap dipakai umum.

Kita sudah mengambil project dari GitHub, menjalankannya, mencoba fiturnya, dan mengujinya. Selamat mencoba, dan terima kasih sudah menonton.
