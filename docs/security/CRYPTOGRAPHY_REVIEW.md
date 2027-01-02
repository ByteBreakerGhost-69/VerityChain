# Tinjauan kriptografi

Semua memakai `node:crypto`, `jose`, dan WebCrypto. Tidak ada algoritma buatan sendiri.

| Keperluan | Pilihan |
|---|---|
| Tanda tangan kredensial, status, dan checkpoint | ES256 |
| Format kredensial | SD-JWT (RFC 9901), `typ: dc+sd-jwt`, mengikuti draft-ietf-oauth-sd-jwt-vc-28 |
| Hash klaim | SHA-256 dengan garam 128 bit per klaim |
| Enkripsi | AES-256-GCM amplop, kunci data dan nonce baru tiap kali |
| Kata sandi | scrypt N=2^17, r=8, p=1 |
| Log | Pohon Merkle RFC 6962, awalan berbeda untuk daun dan simpul |

Hanya ES256 yang diterima, jadi `alg: none` dan pertukaran algoritma ditolak.

## Model kepercayaan penerbit

Kunci **tidak pernah** diambil dari dalam kredensial. Server mencari kunci berdasarkan `kid` **dan** organisasi pemiliknya. Pihak ketiga memulai dari `iss`, mengambil `/.well-known/jwt-vc-issuer/...`, lalu JWKS-nya.

| Keadaan kunci atau penerbit | Kredensial lama |
|---|---|
| Kunci dipensiunkan | tetap sah jika terbit sebelum dipensiunkan |
| Kunci ditandai bocor | tidak sah |
| Organisasi dibekukan | "belum bisa dipastikan", dan JWKS-nya tidak dilayani |

## Ikatan pemegang

1. Peramban membuat pasangan kunci P-256 yang tidak bisa diekspor. Server hanya menerima kunci publik beserta bukti kepemilikan yang terikat ke sesi.
2. Server memeriksa kredensial secara penuh, lalu menandatangani ulang isi yang sama dengan klaim `cnf`. Nomor status lama ditandai dicabut.
3. Pemeriksa membuat permintaan: kode `RQ-`, nonce acak, berlaku 10 menit.
4. Perangkat menandatangani Key Binding JWT berisi `aud`, `nonce`, `iat`, dan `sd_hash`.
5. Server memeriksa tanda tangan penerbit, status, lalu tanda tangan pemegang. Satu permintaan hanya bisa dijawab sekali.

**Batasnya:**

- Ini membuktikan kendali atas **perangkat**, bukan siapa orangnya.
- Kode `PR-` tetap ada untuk kemudahan dan tidak membuktikan pembawanya. Layar hasil menyatakannya.
- Penandatanganan ulang dilakukan platform atas nama penerbit, karena kunci penerbit dititipkan di platform. Tindakannya tercatat di jejak audit penerbit.
- Kode jahat yang berjalan di halaman bisa **memakai** kunci selama halaman terbuka, walau tidak bisa mengambilnya.
- Peramban bisa menghapus kunci, misalnya saat data situs dibersihkan. Pemegang tinggal mengikat ulang.
- Nama peminta ditulis sendiri oleh pemeriksa dan tidak diverifikasi.

## Kunci bocor

| Kunci | Langkah |
|---|---|
| Kunci penerbit | Admin organisasi: Organisasi, putar kunci, tandai bocor. Kredensial yang ditandatanganinya harus diterbitkan ulang |
| `MASTER_KEYS` | Taruh kunci baru di depan, nyalakan ulang, jalankan `keys:rewrap`, hapus yang lama. Kalau database juga bocor, anggap semua isinya terbaca dan putar semua kunci penerbit |
| Kunci penulis kontrak | Pemilik memanggil `setPaused(true)` lalu `setWriter` |
| `INDEX_KEY` | Tidak bisa diganti tanpa menghitung ulang indeks. Kebocorannya memungkinkan orang yang juga memegang database menebak surel penerima |

Variabel lingkungan **tidak** setara dengan HSM. Siapa pun yang bisa membaca lingkungan server bisa membuka semua data.
