# ADR-021: Kunci penerbit di KMS atau HSM

**Keadaan:** dirancang, belum dibuat. Butuh akun berbayar, jadi menunggu keputusan pemilik.

## Masalah

Kunci penerbit tersimpan tersegel, tetapi dibuka di memori server saat menandatangani. Siapa pun yang menguasai server bisa menandatangani atas nama semua penerbit dan menyalin kuncinya.

## Keputusan

Naik dalam dua tahap, dan jangan menulis penyedia palsu hanya supaya terlihat siap.

| Tahap | Yang berubah | Yang dilindungi | Yang belum |
|---|---|---|---|
| 1. Kunci induk di KMS | `seal` dan `unseal` di `crypto.ts` meminta KMS membuka kunci data | salinan database dan variabel lingkungan tidak cukup lagi | server yang dikuasai tetap bisa meminta |
| 2. Kunci penerbit di KMS atau HSM | `signSdJwt` meminta tanda tangan, kuncinya tidak pernah keluar | kunci tidak bisa disalin, dan tiap tanda tangan tercatat di luar server | server yang dikuasai bisa meminta tanda tangan selama belum ketahuan |

## Yang sudah siap

- Semua penandatanganan lewat satu fungsi di `sdjwt.ts`, dan semua penyegelan lewat `crypto.ts`.
- Data tersegel menyimpan nomor versi dan nama kunci induk, jadi format lama dan baru bisa hidup bersama.
- `keys:rewrap` menyegel ulang semua data, dan penerbit bisa memutar kunci tanpa membatalkan kredensial lama.

## Yang harus dikerjakan

1. `seal` dan `unseal` menjadi asinkron, beserta semua pemanggilnya.
2. Penyedia harus mendukung ECDSA P-256 dengan SHA-256. AWS KMS, Google Cloud KMS, dan Azure Key Vault mendukungnya. Tanda tangan DER diubah ke bentuk JOSE.
3. Uji: KMS mati, ditolak, lambat, dan kunci dinonaktifkan. Hasilnya harus "belum bisa menerbitkan", bukan diam-diam kembali ke kunci lokal.
4. Hitung biaya per tanda tangan dan batas lajunya.

Sebelum tahap 1 selesai, jangan menerbitkan ijazah sungguhan.
