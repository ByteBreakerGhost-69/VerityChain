# Audit keamanan

Dilakukan 2 Januari 2027 pada commit awal `116ae27`, lalu diperbaiki di branch `hardening/public-beta`.

**Audit keamanan independen: BELUM DILAKUKAN.** Dokumen ini hasil pemeriksaan internal yang dibantu AI, bukan pengganti auditor luar.

## Keadaan saat audit dimulai

| Pemeriksaan | Hasil sebelum diubah |
|---|---|
| Uji backend | 30 lolos |
| Uji server dengan rantai Hardhat lokal | 12 lolos |
| Uji kontrak | 12 lolos |
| Build antarmuka | berhasil |
| Kerentanan npm | 3 tinggi di `contracts`, 0 di tempat lain |
| GitHub Actions | tidak ada |
| `LICENSE` | tidak ada |

Uji browser tidak dijalankan ulang sebelum perubahan. Catatan lamanya 28 lolos.

## Ringkasan per bidang

| Bidang | Keadaan sekarang | Yang tersisa |
|---|---|---|
| Masuk dan sesi | scrypt N=2^17 dengan garam per akun, token acak 256 bit yang disimpan sebagai hash, cookie `__Host-` HttpOnly, Secure, SameSite=Lax, batas laju, sesi mati setelah ganti sandi | Verifikasi dua langkah (TOTP) tersedia, tetapi belum diwajibkan untuk pengurus organisasi. Passkey belum ada |
| Izin | Setiap rute memeriksa peran di server. Organisasi lain dijawab 404 | Menerbitkan meminta kata sandi tiap jam, tetapi belum butuh persetujuan dua orang |
| Ikatan pemegang | SD-JWT+KB (RFC 9901), sekali pakai, lihat [CRYPTOGRAPHY_REVIEW.md](CRYPTOGRAPHY_REVIEW.md) | Opsional. Kode `PR-` tetap seperti tautan rahasia |
| Enkripsi | AES-256-GCM amplop, kunci data baru per rekaman, terikat ke barisnya, kunci induk bisa diputar | Kunci penerbit dipakai di proses aplikasi, belum HSM, lihat [ADR-021](../architecture/ADR-021-KUNCI-KMS-HSM.md) |
| Kontrak | Pemilik dan penulis wajib berbeda, lonjakan dibatasi | Belum diaudit pihak luar, belum terpasang di jaringan publik |
| Privasi | Klaim tidak masuk log, surel, audit, atau rantai | Tinjauan hukum (UU PDP) belum dilakukan |

## Masa simpan

Dijalankan tiap jam oleh `server/src/bersih.ts`.

| Data | Dihapus |
|---|---|
| Sesi, token surel, batas laju | saat kedaluwarsa |
| Permintaan bukti langsung beserta jawabannya | 1 jam setelah berakhir |
| Kode bukti yang ditarik atau berakhir | setelah 90 hari |
| Undangan | 30 hari setelah berakhir |
| Akun yang tidak pernah dikonfirmasi | setelah 30 hari |
| Surel yang gagal dikirim 12 kali | setelah 7 hari |
| Kredensial, jejak audit, log | tidak dihapus. Jejak audit dan log memang hanya bisa ditambah, tanpa isi klaim |

Pemegang bisa menghapus akunnya sendiri. Akun yang pernah mengurus organisasi tidak bisa, karena jejak penerbitannya harus tetap ada.

Daftar temuan: [ISSUE_REGISTER.md](ISSUE_REGISTER.md). Yang diubah: [REMEDIATION_REPORT.md](REMEDIATION_REPORT.md).
