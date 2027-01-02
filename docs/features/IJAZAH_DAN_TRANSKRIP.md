# Ijazah dan transkrip

Empat templat siap pakai di **Templat, Templat baru**: ijazah dan transkrip untuk perguruan tinggi dan untuk sekolah. Sumbernya `web/src/ijazah.ts`.

## Kedudukannya

Kredensial ini **mendampingi** dokumen resmi, bukan menggantikannya. Peraturan mewajibkan tanda tangan basah atau tanda tangan elektronik **tersertifikasi**, dan nomor ijazah nasional hanya diterbitkan sistem kementerian. VerityChain tidak memenuhi keduanya. Keterangan itu tampil di formulir terbit, dompet, dan hasil pemeriksaan, serta ikut di Type Metadata. Jangan dihapus sebelum ada tinjauan hukum.

## Dari peraturan ke klaim

Disusun 2 Januari 2027 dari teks [Permendikbudristek 50/2024](https://pasal.id/peraturan/permen/permendikbudristek-no-50-tahun-2024) dan [58/2024](https://pasal.id/peraturan/permen/permendikbudristek-no-58-tahun-2024). Situs itu bukan sumber resmi dan lampiran formatnya tidak terbaca, jadi **cocokkan dengan salinan di JDIH** sebelum dipakai lembaga sungguhan.

| Isi minimum | Perguruan tinggi | Sekolah |
|---|---|---|
| Nomor ijazah nasional atau nomor transkrip | klaim | klaim |
| Nama lembaga | nama penerbit | nama penerbit |
| Lambang lembaga | **tidak ada**, hanya segel pixel penerbit | tidak diminta |
| Nomor pokok lembaga | klaim | klaim (NPSN) |
| Program, program studi, dan nomornya | klaim | tidak berlaku |
| Nama, tempat dan tanggal lahir | klaim | klaim |
| NIM atau NISN | klaim | klaim |
| Gelar dan singkatannya | klaim, di ijazah | tidak berlaku |
| Pernyataan lulus dan nomor keputusan | tidak diminta | klaim, di ijazah |
| Tanggal kelulusan | klaim, di ijazah | klaim |
| Daftar nilai | klaim terstruktur | klaim terstruktur |
| IPK | klaim, dicocokkan | rata-rata, opsional, dicocokkan |
| Foto pemilik | tidak diminta | **tidak ada**, karena unggah berkas belum dibuka ([ADR-020](../architecture/ADR-020-EDUCATIONAL-DOCUMENT-UPLOADS.md)) |
| Tempat, tanggal, nama, jabatan penanda tangan | klaim, milik dokumen asli | sama |

Nama klaim sengaja tetap berbahasa Indonesia di semua bahasa antarmuka, karena dokumennya wajib berbahasa Indonesia.

## Daftar nilai

- Satu klaim berisi larik. Mata kuliah: `code`, `name`, `credits`, `grade`, `point`. Mata pelajaran: `name`, `score`. Paling banyak 120 baris.
- Ditandatangani sebagai data terstruktur, jadi dompet dan pemeriksa lain bisa membacanya. Mengubah satu huruf nilai membuat pemeriksaan gagal.
- **Dibuka utuh atau tertutup utuh.** Kalau bisa dipilih per baris, pemegang bisa memperlihatkan nilai bagus saja. IPK bisa dibuka sendiri.
- IPK dan rata-rata dihitung ulang di server. Selisih 0,01 dibolehkan karena sebagian kampus memotong, bukan membulatkan.
- Bobot huruf terisi otomatis menurut skala yang umum dan bisa diubah, karena skalanya berbeda di tiap kampus.
- Kolom dari Excel atau Google Sheets bisa langsung ditempel. Urutannya kode, nama, SKS, nilai, lalu bobot kalau ada.

Uji: `server/test/ijazah.test.ts` dan bagian 6 di `e2e/uji.ts`.

## Belum ada

Foto, lambang lembaga, SKPI, penerbitan banyak orang sekaligus, dan pencocokan nomor ijazah ke sistem kementerian.
