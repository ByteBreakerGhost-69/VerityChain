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

**Belum terbukti:** dompet sungguhan seperti EUDI Wallet, protokol OpenID4VCI dan OpenID4VP (belum ada di VerityChain), dan pemeriksa milik pihak lain yang berjalan di internet. Jangan menyebut VerityChain kompatibel dengan dompet tertentu sebelum itu diuji.

`locale` di Type Metadata berisi `und` karena penerbit menulis label dalam bahasanya sendiri tanpa menyebutkannya.
