# Masa simpan data

Dijalankan otomatis oleh `server/src/bersih.ts` paling lama sekali tiap jam selama ada yang membuka situs. Diuji di `server/test/penguatan.test.ts`.

| Data | Dihapus | Alasan |
|---|---|---|
| Batas laju (alamat internet sebagai kode acak) | saat kedaluwarsa, paling lama 2 hari | mencegah penyalahgunaan |
| Sesi, token surel | saat kedaluwarsa (7 hari, 24 jam, atau 1 jam) | tidak berguna lagi |
| Permintaan bukti langsung dan jawabannya | 1 jam setelah berakhir | berisi klaim yang dibuka pemegang |
| Tawaran ke dompet lain | 1 jam setelah berakhir | sekali pakai |
| Kode bukti | 90 hari setelah berakhir atau ditarik | pemegang bisa melihat riwayat berbaginya |
| Undangan | 30 hari setelah berakhir | admin bisa memeriksa siapa yang diundang |
| Akun tidak dikonfirmasi | 30 hari | bisa jadi didaftarkan orang lain |
| Surel gagal kirim | 7 hari setelah percobaan ke-12 | memberi waktu memperbaiki |
| Akun aktif | saat pemiliknya menghapus | |
| Kredensial | tidak otomatis | milik catatan penerbit, **perlu keputusan hukum** |
| Jejak audit dan log sidik | tidak dihapus | hanya bisa ditambah, tanpa isi klaim |

**Cadangan** tetap memuat data yang sudah dihapus sampai berkas cadangannya dibuang. Simpan paling lama 90 hari, lalu hapus. Setelah memulihkan cadangan, ulangi penghapusan akun yang diminta sejak cadangan itu dibuat.

## Yang perlu diputuskan ahli hukum

- Berapa lama penerbit wajib menyimpan kredensial, misalnya ijazah.
- Apakah nama samaran di jejak audit boleh disimpan tanpa batas setelah akunnya dihapus.
