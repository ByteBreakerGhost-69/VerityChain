# VerityChain web

Antarmuka React, TypeScript, dan Vite. Semua data datang dari API di `server/` lewat `src/api.ts` dan `src/store.tsx`. Cara menjalankan ada di README utama.

- Dua gaya, `biasa` dan `pixel`, memakai markup yang sama dan diatur lewat `data-style` di `<html>` (`src/prefs.tsx`, token di `src/styles.css`).
- Gerak bersama (butiran, kartu miring, penanda meluncur, pengaman galat) ada di `src/motion.tsx`.
- Maskot ada di `src/pixel/ghost.tsx`, disalin sel demi sel dari banner profil GitHub ByteBreakerGhost-69.
