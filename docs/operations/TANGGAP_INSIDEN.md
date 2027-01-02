# Tanggap insiden

Pemilik project adalah penanggung jawab semua insiden sampai ada orang kedua. Catat waktu setiap langkah, dalam WIB.

| Tingkat | Contoh | Mulai ditangani |
|---|---|---|
| Kritis | kunci bocor, data orang terbuka, kredensial palsu terbit | segera |
| Tinggi | akun admin dibajak, situs mati | 4 jam |
| Sedang | surel macet, log tertinggal | 1 hari |

## Langkah pertama

1. **Simpan bukti dulu.** Unduh log Vercel (paket gratis hanya menyimpan 1 jam) dan buat [cadangan](../deployment/BACKUP_AND_RECOVERY.md).
2. Jalankan `npm run admin -- audit:verify`, lalu buka Pengelolaan, **Keadaan server**.
3. Hentikan sumbernya dengan tabel di bawah.
4. Jangan menghapus jejak audit atau menimpa database.

| Kejadian | Tindakan |
|---|---|
| Akun orang dibajak | `user:disable <surel>`, hubungi pemiliknya lewat jalur lain, lalu `user:enable` |
| HP dan kode pemulihan hilang | periksa identitasnya, lalu `mfa:reset <surel>` |
| Penerbit disalahgunakan | Pengelolaan, **Bekukan**. Semua kredensialnya langsung menjadi "belum bisa dipastikan" |
| Kunci penerbit bocor | Organisasi, **Ganti kunci**, pilih "mungkin bocor". Semua kredensial kunci itu harus diterbitkan ulang |
| `MASTER_KEYS` bocor | kunci baru di depan, pasang ulang, `keys:rewrap`, buang yang lama. Kalau database juga bocor, anggap semua terbaca |
| `BREVO_API_KEY` bocor | cabut di Brevo, buat baru, pasang ulang |
| Database hilang atau rusak | [pulihkan cadangan](../deployment/BACKUP_AND_RECOVERY.md) ke database **baru** |
| Versi baru rusak | Vercel, Deployments, versi sebelumnya, **Instant Rollback**. Migrasi hanya menambah, jadi versi lama tetap berjalan |

## Memberi tahu orang

Kalau data pribadi terbuka, UU PDP mewajibkan pemberitahuan tertulis ke pemilik data dan lembaga yang berwenang paling lambat **3 x 24 jam**. ⚖️ Alamat dan cara melapor ke lembaga itu harus dipastikan ahli hukum.

Isinya: data apa yang terbuka, kapan dan bagaimana, apa yang sudah dilakukan, dan apa yang perlu dilakukan pengguna. Tulis yang sudah pasti saja.

## Setelahnya

Dalam 7 hari, tulis kronologi, penyebab, dampak, dan perubahan yang mencegahnya terulang, beserta ujinya. Jangan mencari siapa yang salah.

**Latihan:** belum pernah. Jadwalkan dua kali setahun: pulihkan cadangan ke database kosong, dan coba bekukan satu penerbit uji.
