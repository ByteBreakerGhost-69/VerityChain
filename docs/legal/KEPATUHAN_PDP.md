# Kepatuhan UU Pelindungan Data Pribadi

> **Draf kerja, bukan nasihat hukum.** Disusun dari kode, lalu dipetakan ke UU Nomor 27 Tahun 2022. Semua baris bertanda ⚖️ harus diperiksa ahli hukum sebelum VerityChain dipakai lembaga sungguhan.

Halaman untuk pengguna: [Kebijakan privasi](https://verity-chain.vercel.app/#/privasi) dan [Ketentuan layanan](https://verity-chain.vercel.app/#/ketentuan), sumbernya `web/src/pages/Hukum.tsx`.

## Peran

| Data | Pengendali | Prosesor |
|---|---|---|
| Akun, sesi, keamanan | Pemilik VerityChain | Vercel, Neon, Brevo |
| Isi kredensial | Organisasi penerbit | VerityChain, lalu Vercel dan Neon |

⚖️ Perjanjian pemrosesan data antara VerityChain dan tiap penerbit **belum ada**. Nama dan alamat resmi pengendali juga belum dicantumkan.

## Catatan kegiatan pemrosesan

| Kegiatan | Data | Tujuan | Dasar yang diusulkan ⚖️ | Lokasi |
|---|---|---|---|---|
| Membuka akun | nama, surel, hash sandi, bahasa | menjalankan layanan | perjanjian | Neon, Singapura |
| Menjaga akun | sesi, jenis peramban, rahasia dua langkah (tersegel) | keamanan | kepentingan yang sah | Neon, Singapura |
| Menerbitkan dan menyimpan kredensial | klaim dan surel penerima (tersegel) | atas perintah penerbit | ditentukan penerbit | Neon, Singapura |
| Berbagi bukti | penerima, keperluan, klaim yang dipilih | permintaan pemegang | persetujuan | Neon, Singapura |
| Surel layanan | surel, isi surel tanpa klaim | pemberitahuan | perjanjian | Brevo, Uni Eropa |
| Jejak audit | nama samaran, tindakan | pertanggungjawaban | kepentingan yang sah | Neon, Singapura |

## Hak pemilik data

| Hak | Di aplikasi | Bukti |
|---|---|---|
| Mendapat informasi | halaman Kebijakan privasi, tiga bahasa | `e2e/uji.ts` |
| Mengakses dan memindahkan data | Akun, **Unduh dataku** (JSON) | `aman.test.ts` |
| Memperbaiki | Akun, **Simpan nama**. Isi kredensial lewat penerbit | `aman.test.ts` |
| Menghapus dan mengakhiri | Akun, **Hapus akun** | `penguatan.test.ts` |
| Menarik persetujuan | Dompet, **Tarik akses** | `kredensial.test.ts` |
| Mengajukan keberatan | halaman Kontak | dikerjakan manual |

Undang-undang memberi tenggat 3 x 24 jam untuk beberapa permintaan. Tiga hak pertama langsung terpenuhi di aplikasi. Permintaan lewat Kontak harus dipantau pemilik.

**Belum bisa:** mengganti alamat surel sendiri, dan menghapus akun yang pernah mengurus organisasi.

## Penilaian dampak

| Risiko | Kemungkinan | Dampak | Yang menahan | Sisa |
|---|---|---|---|---|
| Database bocor | rendah | tinggi | klaim, rahasia dua langkah, dan kunci tersegel; kuncinya di luar database | nama dan surel akun terbaca |
| Server dikuasai | rendah | sangat tinggi | tidak ada jalan masuk lain, rahasia tidak pernah dicatat | butuh [KMS atau HSM](../architecture/ADR-021-KUNCI-KMS-HSM.md) |
| Akun penerbit dibajak | sedang | tinggi | dua langkah, konfirmasi sandi, kabar surel | dua langkah belum diwajibkan |
| Pemeriksa meminta berlebihan | sedang | sedang | pemegang memilih klaim, nama peminta ditandai tidak diperiksa | orang tetap bisa tertipu |
| Pelacakan lewat sidik | rendah | sedang | kode bukti tidak memuat sidik, salinan baru saat diikat | pemegang yang memberi berkas yang sama ke dua pihak bisa dicocokkan |

## Daftar tindakan pemilik

- [ ] ⚖️ Ahli hukum memeriksa dokumen ini, kebijakan privasi, dan ketentuan layanan
- [ ] ⚖️ Identitas dan alamat resmi pengendali data dicantumkan
- [ ] ⚖️ Dasar transfer data ke luar negeri (Singapura dan Uni Eropa) ditetapkan
- [ ] ⚖️ Diputuskan apakah perlu pejabat pelindungan data dan pendaftaran PSE
- [ ] Perjanjian pemrosesan data dengan Vercel, Neon, dan Brevo diperiksa dan disimpan
- [ ] Perjanjian dengan penerbit disiapkan sebelum ada lembaga sungguhan
