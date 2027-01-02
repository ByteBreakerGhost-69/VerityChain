# Dari PRD ke kode

`VerityChain_PRD_Bundle` berisi 120 PRD, rata-rata 1.268 kata. Diukur per baris, **97% isinya kalimat yang sama di sedikitnya 60 PRD**. Yang benar-benar khusus hampir selalu hanya judul, nomor, dan kalimat tujuan. Jadi PRD dipakai sebagai daftar tujuan, sedangkan aturan yang berlaku ada di kode, uji, [BACKEND.md](BACKEND.md), dan [BLOCKCHAIN.md](BLOCKCHAIN.md).

PRD tidak dihapus atau diubah. Kriteria penerimaan di tabel ini berasal dari kode dan uji, bukan dari PRD.

| PRD | Kemampuan | Kode | Uji | Keadaan |
|---|---|---|---|---|
| 011 sampai 040 | Tampilan, maskot, gerak, gerak dikurangi | `web/src` | `e2e/uji.ts` | ada. Uji regresi visual (106) belum |
| 041, 046, 047 | Model data, templat, penerbitan | `credentials.ts`, `routes/orgs.ts` | `kredensial.test.ts` | ada. Templat ijazah dan transkrip belum |
| 042, 049, 050 | Siklus hidup, pencabutan, kedaluwarsa | `credentials.ts`, `/status/:id` | `kredensial.test.ts` | ada. Perpanjangan otomatis belum |
| 043 | Kesesuaian standar | `sdjwt.ts`, `/vct` | `pemegang.test.ts` | sebagian. OpenID4VCI dan VP belum |
| 044, 112 | Profil dan peninjauan penerbit | `routes/admin.ts` | `kredensial.test.ts` | sebagian. Tingkat kepercayaan penerbit belum |
| 045, 048, 076 | Kendali privasi dan presentasi | `routes/wallet.ts`, `Jawab.tsx` | `pemegang.test.ts`, browser | ada |
| 051 sampai 060 | Kontrak dan rantai | `VerityAnchor.sol`, `chain.ts` | kontrak, `rantai.uji.ts` | lokal saja. Registri penerbit dan status di rantai sengaja tidak dibuat |
| 062, 079 | IPFS dan unggah berkas | | | sengaja tidak ada, lihat [ADR-020](architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md) |
| 063, 077 | Kunci dan rahasia | `crypto.ts`, `kunci.ts`, `config.ts` | `penguatan.test.ts` | sebagian. KMS/HSM belum |
| 064, 065, 067, 099 | Skema, masa simpan, cadangan | `migrations`, `bersih.ts`, `ops` | `migrasi.test.ts`, `uji-postgres.sh` | ada. Jadwal cadangan belum |
| 066 | Keutuhan jejak audit | `audit.ts`, `log.ts` | `kredensial.test.ts`, `penguatan.test.ts` | ada |
| 071, 074, 078 | Ancaman, peran, penyalahgunaan | `http.ts`, [THREAT_MODEL.md](security/THREAT_MODEL.md) | `kredensial.test.ts` | ada |
| 072 | Autentikasi | `routes/auth.ts` | `akun.test.ts`, `penguatan.test.ts` | sebagian. Passkey belum |
| 073, 086 | Dompet kripto | skrip pemasangan saja | | sengaja tidak dipakai untuk masuk |
| 080 | Laporan celah | `/.well-known/security.txt` | `penguatan.test.ts` | menunggu surel dari pemilik |
| 083, 105 | API verifikasi | `routes/public.ts` | `kredensial.test.ts` | ada. Dokumen OpenAPI belum |
| 085, 087 | Webhook dan penyedia identitas | | | belum |
| 092, 093 | Pekerjaan latar dan log | `main.ts`, `mail.ts` | `rantai.uji.ts` | ada. Metrik dan pelacakan belum |
| 098, 119 | Pemasangan dan CI | `.github`, `vercel.json` | CI | terpasang di Vercel, pendaftaran ditutup |
| 107, 108, 109 | Aksesibilitas, kinerja, lintas peramban | `e2e`, `bench` | keduanya | sebagian. Safari, Firefox, dan HP sungguhan belum |
| 114 | Dukungan pengguna dan sengketa | halaman Kontak | browser | sebagian. Alur sengketa belum |
| 118 | Kontribusi sumber terbuka | | | menunggu keputusan lisensi |

PRD yang tidak disebut belum dipetakan satu per satu, jadi jangan dianggap selesai.
