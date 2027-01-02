# Rancangan backend VerityChain

Dokumen ini menjelaskan keputusan, batas kepercayaan, dan cara kerja backend di `server/`. Isi ijazah dan transkrip nilai sengaja belum ditentukan; backend menerima templat klaim apa pun yang dibuat penerbit.

## 1. Gambaran besar

```
Peramban (web/)  ──HTTPS──>  API (server/, Node 24 + Hono)  ──>  PostgreSQL
                                   │
                                   ├─ Surel (SMTP)
                                   ├─ Kunci induk (variabel lingkungan / KMS)
                                   └─ Log transparansi  ──akar Merkle──>  Kontrak pintar (opsional)
```

Satu layanan, satu database. Penerbitan, status, dan audit harus berubah bersama dalam satu transaksi, jadi memecahnya menjadi banyak layanan sekarang hanya menambah cara untuk gagal.

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Format kredensial | SD-JWT VC (`dc+sd-jwt`, RFC 9901) | Pengungkapan sebagian adalah inti produk. Tiap klaim di-hash dengan garam, jadi klaim tertutup benar-benar tidak terkirim |
| Tanda tangan | ES256 (P-256) | Didukung luas oleh dompet digital dan HSM |
| Status | Token Status List (IETF) | Pemeriksa mengunduh daftar besar, penerbit tidak tahu kredensial mana yang diperiksa |
| Integritas | Pohon Merkle RFC 6962, checkpoint bertanda tangan | Membuktikan sidik tercatat tanpa data pribadi. Akar pohon dan ukurannya adalah satu-satunya hal yang dikirim ke rantai |
| Database | PostgreSQL | Transaksi dan batasan yang kuat. Pengembangan memakai PostgreSQL tertanam (PGlite) dengan SQL yang sama |
| Sesi | Cookie HttpOnly, token acak disimpan sebagai hash | Bisa dicabut seketika, tidak terbaca JavaScript |

## 2. Yang dibuktikan dan tidak

Hasil "cocok" berarti: tanda tangan penerbit sah, isi tidak berubah, sidik tercatat di log, dan status aktif saat diperiksa. Hasil itu **tidak** berarti pernyataan penerbit benar atau pembawanya adalah pemiliknya.

## 3. Peran dan izin

| Peran | Ruang lingkup | Boleh |
|---|---|---|
| Pemegang | diri sendiri | melihat kredensialnya, membagikan, menarik akses, mengekspor |
| Petugas | organisasinya | membuat templat, menerbitkan, menangguhkan, mencabut |
| Admin organisasi | organisasinya | semua hak petugas, mengelola anggota, memutar kunci |
| Auditor | organisasinya | membaca daftar dan jejak audit |
| Pengelola platform | semua organisasi | meninjau dan membekukan penerbit. Tidak bisa membuka klaim |
| Publik | tanpa akun | memeriksa kode |

Semua izin diperiksa di server pada tiap permintaan. Objek milik organisasi lain dijawab 404, bukan 403, supaya keberadaannya tidak bocor. Tindakan berdampak besar (mencabut, memutar kunci, mengubah anggota, mengubah status penerbit) meminta kata sandi lagi jika konfirmasi terakhir lebih dari 10 menit.

## 4. Alur utama

**Penerbit baru:** daftar akun, verifikasi surel, ajukan organisasi, ditinjau pengelola platform, kunci penerbit dibuat, baru bisa menerbitkan.

**Menerbitkan:** validasi terhadap versi templat, buat garam dan disclosure, tanda tangani, enkripsi, ambil indeks status acak, tambahkan sidik ke log, tulis audit. Semua dalam satu transaksi. `Idempotency-Key` membuat pengiriman ulang tidak menghasilkan kredensial ganda. Penerima mendapat surel tanpa isi klaim.

**Menerima:** kredensial terikat ke alamat surel. Akun dengan surel yang sama dan sudah terverifikasi langsung melihatnya di dompet.

**Membagikan:** pemegang memilih klaim, penerima, keperluan, dan masa berlaku. Kode bukti `PR-XXXX-XXXX-XXXX` (sekitar 59 bit acak) disimpan sebagai hash.

**Membuktikan langsung:** pemeriksa membuat permintaan `RQ-XXXX-XXXX` yang berlaku 10 menit. Pemegang menjawab dari perangkat yang menyimpan kuncinya (SD-JWT+KB). Kredensial yang belum diikat ditandatangani ulang bersama kunci perangkat itu. Rinciannya di [CRYPTOGRAPHY_REVIEW.md](security/CRYPTOGRAPHY_REVIEW.md).

**Memeriksa:** kode dikirim lewat badan POST, tidak pernah lewat URL server. Server memeriksa ulang tanda tangan, disclosure, log, dan status setiap kali.

## 5. Data

| Data | Perlindungan |
|---|---|
| Klaim, nama dan surel penerima, kode bukti | AES-256-GCM, satu kunci data per rekaman, dibungkus kunci induk, terikat ke ID barisnya |
| Kunci privat penerbit dan log | sama seperti di atas |
| Pencarian surel penerima | HMAC dengan kunci terpisah |
| Kata sandi | scrypt (N=2^17, r=8, p=1) |
| Token sesi, verifikasi, undangan | hanya SHA-256 yang disimpan |
| Jejak audit | rantai hash, pemicu database menolak ubah dan hapus. Tanpa isi klaim |
| Log transparansi | hanya SHA-256 dari kredensial bergaram |

Skema lengkap ada di `server/migrations/`.

## 6. Ancaman utama

| Ancaman | Penanganan |
|---|---|
| Database bocor | klaim dan kunci terenkripsi, kunci induk tidak ada di database |
| Isi database diubah | tanda tangan, disclosure, dan log tidak lagi cocok; hasilnya "Tanda tangan tidak cocok" |
| Menebak kode | ruang kode besar, batas laju per alamat IP, jawaban seragam |
| Menebak kata sandi | batas laju per akun dan per IP, paling banyak dua hitungan scrypt bersamaan, waktu jawab sama untuk akun yang tidak ada |
| CSRF dan XSS | cookie SameSite, pemeriksaan Origin, hanya JSON, CSP ketat |
| Petugas nakal | audit berantai, konfirmasi ulang, pembekuan oleh platform |
| Kunci penerbit bocor | putar kunci; kunci lama yang ditandai bocor membuat kredensialnya gagal diperiksa |
| Menyangkal isi log | checkpoint bertanda tangan dan bukti inklusi yang bisa diunduh siapa pun |

Batas yang diketahui: kunci penerbit masih berada di proses aplikasi, jadi server yang dikuasai penuh bisa menandatangani. Untuk skala nasional pindahkan ke HSM/KMS. Kode `PR-` bekerja seperti tautan rahasia dan bisa diteruskan; untuk membuktikan pemegangnya, pakai bukti langsung.

## 7. API

Semua di bawah `/api`. Galat selalu `{ "error": { "code", "message", "fields"? }, "id" }`, dengan `id` yang sama di log server.

- Akun: `POST /auth/register|verify|login|logout|confirm|forgot|reset|password|delete`, `GET /auth/me`, `GET|DELETE /auth/sessions`
- Organisasi: `POST /orgs`, `GET|POST /orgs/:org/templates`, `GET|POST /orgs/:org/credentials`, `POST /orgs/:org/credentials/:id/status`, `GET /orgs/:org/audit`, `GET|POST|DELETE /orgs/:org/members`, `POST /orgs/:org/keys/rotate`, `POST /invites/accept`
- Dompet: `GET /wallet`, `POST /wallet/presentations`, `POST /wallet/presentations/:id/withdraw`, `GET /wallet/credentials/:id/export`, `GET /wallet/holder-nonce`, `POST /wallet/credentials/:id/bind`, `POST /wallet/requests/open|answer`
- Publik: `POST /verify`, `POST /verify/requests`, `POST /verify/requests/result`, `GET /site`
- Platform: `GET /admin/orgs`, `POST /admin/orgs/:org/state`, `GET /admin/audit`, `GET /admin/chain`, `GET /admin/network`
- Standar: `/.well-known/jwt-vc-issuer/issuers/:slug`, `/issuers/:slug/jwks.json`, `/vct/:id/:versi`, `/status/:id`, `/log/checkpoint`, `/log/proof/:credentialHash`, `/log/jwks.json`
- Operasional: `/healthz`, `/readyz`

## 8. Operasional

- Migrasi berjalan maju dan tercatat dengan checksum; berkas yang sudah dipakai tidak boleh diubah.
- Log server berformat JSON tanpa badan permintaan, kode, atau surel.
- Cadangkan database dan kunci induk **di tempat terpisah**. Tanpa kunci induk, klaim tidak bisa dipulihkan.
- `npm run admin -- audit:verify` memeriksa rantai audit dan akar log; jalankan terjadwal.
- `keys:rewrap` menyegel ulang semua data setelah `MASTER_KEYS` diputar. `user:disable` menonaktifkan akun.
- Cadangan terenkripsi dan pemulihan: [BACKUP_AND_RECOVERY.md](deployment/BACKUP_AND_RECOVERY.md).

## 9. Tahap berikutnya

1. Isi ijazah dan transkrip nilai, disusun bersama.
2. Memasang kontrak jangkar di jaringan publik. Kontrak dan penghubungnya sudah ada, lihat [BLOCKCHAIN.md](BLOCKCHAIN.md); tinggal memilih jaringan dan dompet.
3. Passkey untuk login.
4. Persetujuan dua orang sebelum penerbitan, dan penerbitan massal.
5. KMS/HSM, tinjauan keamanan independen, dan tinjauan hukum (UU PDP) sebelum dipakai umum.
