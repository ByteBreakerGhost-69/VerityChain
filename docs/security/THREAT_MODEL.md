# Model ancaman

Batas kepercayaan: peramban, server, database, penyedia surel, dan blockchain. Yang paling berharga: kunci penerbit, `MASTER_KEYS`, isi klaim, dan akun admin.

| Ancaman | Jalannya | Yang menahan | Risiko tersisa |
|---|---|---|---|
| Penerbit jahat | Menerbitkan pernyataan palsu | Peninjauan pengelola, jejak audit, pembekuan | **Tidak bisa dicegah kriptografi.** Layar hasil menyatakannya |
| Akun penerbit dibajak | Sandi dicuri, lalu menerbitkan | Verifikasi dua langkah, batas laju, konfirmasi sandi untuk menerbitkan, mencabut, dan mengganti kunci, kabar surel | Dua langkah belum diwajibkan. Sesi yang dicuri masih bisa menerbitkan sampai satu jam setelah konfirmasi terakhir |
| Akun pemegang dibajak | Masuk dan mengikat ke perangkat lain | Dua langkah, konfirmasi sandi, riwayat dan surel memberi tahu setiap pengikatan | Kotak masuk yang ikut dibajak |
| Pemeriksa jahat | Meminta klaim berlebih atau menyamar | Pemegang memilih klaim, nama peminta ditandai tidak diperiksa | Manusia tetap bisa tertipu |
| Pengelola jahat | Membekukan atau menyetujui sembarangan | Tidak bisa menyetujui pengajuannya sendiri, tidak melihat klaim, tercatat | Dua pengelola bisa bersekongkol |
| Database bocor | Membaca isi tabel | Enkripsi, hash token, kunci di luar database | Nama dan surel akun, nama organisasi, serta tujuan berbagi terbaca |
| Database diubah | Mengganti status atau isi | Tanda tangan, log, riwayat hanya-tambah, rantai audit | Pemilik hak superuser bisa mematikan pemicu. Ketahuan lewat `audit:verify` |
| Kunci tanda tangan dicuri | Menguasai server | Kunci tersegel, pemutaran, tanda bocor | **Server yang dikuasai penuh bisa menandatangani.** Butuh KMS/HSM |
| Sesi dicuri | XSS atau perangkat bersama | CSP, HttpOnly, sesi berakhir, keluarkan perangkat | Perangkat yang sudah terinfeksi |
| Kredensial disalin | Mengirim berkas atau kode `PR-` | Bukti langsung, tarik akses, masa berlaku | Kode `PR-` bisa diteruskan |
| Nama palsu di surel resmi | Mengajukan organisasi bernama bank, lalu mengundang korban | Undangan baru terbuka setelah organisasi disetujui | Nama penerbit yang disetujui tetap harus diperiksa pengelola |
| Kotak masuk dibanjiri | Mendaftarkan surel korban berulang kali | Lima kali per jam per alamat, sama untuk akun yang ada maupun tidak | Jatah harian pengirim surel tetap terbatas |
| Tawaran dompet dicuri | Memotret kode QR OpenID4VCI | PIN terpisah, lima percobaan, sekali pakai, 10 menit, surel setelah terikat | Orang yang melihat QR dan PIN sekaligus |
| Presentasi diputar ulang | Mengirim ulang jawaban | Nonce, sekali pakai, `aud`, 5 menit | Tidak diketahui |
| Penyalahgunaan API | Banjir permintaan | Batas laju, batas ukuran, antrean sandi | Serangan besar butuh perlindungan di depan server |
| Log Merkle diubah | Mengganti daun atau simpul | Checkpoint bertanda tangan, pemicu, catatan di rantai | Tanpa rantai publik, operator masih bisa menulis ulang semuanya |
| Kunci penulis kontrak dicuri | Mencatat akar palsu | `MAX_GROWTH`, jeda, pencocokan dengan log | Akar palsu tetap tercatat sampai kontrak diganti |
| Pemilik kontrak dibajak | Mengganti penulis | Kepemilikan dua langkah, disarankan multisig | Multisig belum dibuat |
| Penipuan dukungan | Mengganti alamat tujuan | Alamat hanya dari pengaturan server, EIP-55, kode pemeriksa QRIS | Siapa pun yang menguasai pengaturan server |
| Notifikasi pembayaran palsu | Mengirim status lunas | Tidak ada titik masuk untuk itu | Tidak berlaku selama tidak ada integrasi pembayaran |
| Rantai pasok | Paket npm disusupi | Lockfile, audit, tanda tangan paket, action dikunci ke commit | Serangan yang belum diketahui |

## Persiapan untuk auditor luar

Urut dari yang paling penting:

1. `server/src/sdjwt.ts`, `credentials.ts`, dan `routes/wallet.ts`: penandatanganan ulang dan Key Binding.
2. `server/src/crypto.ts` dan pengelolaan kunci.
3. `contracts/src/VerityAnchor.sol` sebelum dipasang di jaringan utama.
4. Uji penetrasi di lingkungan percobaan milik sendiri, bukan di data sungguhan.
5. Tinjauan hukum: UU PDP, masa simpan, dan perjanjian dengan penerbit.
