# Laporan interoperabilitas

Diuji dengan [`@sd-jwt/sd-jwt-vc`](https://www.npmjs.com/package/@sd-jwt/sd-jwt-vc) 0.25 dari OpenWallet Foundation Labs, pustaka yang ditulis pihak lain. Ujinya ada di `server/test/pemegang.test.ts`.

| Yang diuji | Hasil |
|---|---|
| Membaca dan memeriksa tanda tangan kredensial kami | lolos |
| Mengambil kunci lewat metadata penerbit | lolos |
| Mengambil daftar status dan mengenali pencabutan | lolos |
| Mengambil Type Metadata dari `vct` | lolos |
| Memeriksa Key Binding dan menolak nonce lain | lolos |
| Presentasi yang dibuat pustaka itu diterima server kami | lolos |

Pustaka tersebut mengikuti draft 15, sedangkan metadata kami mengikuti draft 28. Bagian yang kami pakai cocok untuk keduanya.

## Dompet pihak lain: OpenID4VCI 1.0

Diuji dengan [`@openid4vc/openid4vci`](https://www.npmjs.com/package/@openid4vc/openid4vci) 0.12, pustaka yang ditulis pihak lain. Ujinya ada di `server/test/aman.test.ts`.

| Yang diuji | Hasil |
|---|---|
| Membaca tawaran, metadata penerbit, dan metadata server otorisasi | lolos |
| Menukar kode dan PIN dengan token | lolos |
| Mengambil nonce, membuat bukti kunci, dan menerima kredensial SD-JWT VC | lolos |
| Kredensial terikat ke kunci dompet itu | lolos |
| PIN, token, nonce, dan bukti yang salah ditolak dengan kode galat standar | lolos |

Yang didukung hanya alur pre-authorized code dengan PIN, format `dc+sd-jwt`, bukti `jwt`, dan ES256. Belum ada: alur authorization code, DPoP, attestation dompet, penerbitan massal, dan jawaban terenkripsi.

**Mati secara bawaan.** Nyalakan dengan `OID4VCI=1` setelah dicoba dengan dompet sungguhan.

**Belum terbukti:** dompet sungguhan seperti EUDI Wallet, protokol OpenID4VP (belum ada, jadi dompet lain belum bisa menjawab permintaan bukti di sini), dan pemeriksa milik pihak lain yang berjalan di internet. Jangan menyebut VerityChain kompatibel dengan dompet tertentu sebelum itu diuji.

`locale` di Type Metadata berisi `und` karena penerbit menulis label dalam bahasanya sendiri tanpa menyebutkannya.
