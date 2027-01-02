# VerityChain web

Antarmuka React, TypeScript, dan Vite. Semua data datang dari API di `server/` lewat `src/api.ts` dan `src/store.tsx`. Cara menjalankan ada di README utama.

## Kerangka

- `src/site.tsx` berisi bilah atas, menu bahasa, menu tampilan, menu HP, kaki halaman, dan kepala halaman publik. Beranda, Periksa, Kontak, dan Dukung memakainya, baik untuk tamu maupun pemilik akun.
- `src/App.tsx` berisi rute dan kerangka aplikasi untuk penerbit, pemegang, dan pengelola. Bilah atasnya memakai menu yang sama.
- Dua gaya, `biasa` dan `pixel`, memakai markup yang sama dan diatur lewat `data-style` di `<html>` (`src/prefs.tsx`). Semua warna, sudut, jarak, dan lebar isi berasal dari token di awal `src/styles.css`.
- Gerak bersama (butiran, kartu miring, penanda meluncur, pengaman galat) ada di `src/motion.tsx`.
- Maskot ada di `src/pixel/ghost.tsx`, disalin sel demi sel dari banner profil GitHub ByteBreakerGhost-69.

## Bahasa

Kalimat Indonesia di kode sekaligus menjadi kunci terjemahannya. Terjemahannya ada di `src/bahasa/en.ts` dan `src/bahasa/zh.ts`.

| Pakai | Untuk |
|---|---|
| `t('...')` | teks yang digambar sekarang |
| `live(() => ...)` | daftar di tingkat modul yang berisi `t()`. Panggil hasilnya sebagai fungsi |
| `src('...')` lalu `ts(...)` saat ditampilkan | pesan yang disimpan di state, misalnya kesalahan formulir |

**Jangan memanggil `t()` langsung di tingkat modul.** Hasilnya terkunci pada bahasa pertama dan tidak ikut berganti.

Bahasa awal ditentukan berurutan: pilihan yang tersimpan, zona waktu (Indonesia atau Tiongkok), bahasa peramban, lalu Inggris. Menggantinya menggambar ulang seluruh tampilan tanpa memuat ulang halaman, jadi isian dan hasil pemeriksaan tetap ada.

`npm run build` berhenti kalau ada kalimat yang belum diterjemahkan atau isiannya berbeda. Uji browser juga mencari kalimat Indonesia yang tertinggal di setiap halaman.
