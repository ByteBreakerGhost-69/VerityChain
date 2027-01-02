// Membuat docs/PRD_TRACEABILITY.md dari PRD_INDEX.json, dan memastikan setiap kode dan uji yang disebut benar-benar ada.
// node scripts/cek-prd.mjs         memeriksa saja (dipakai CI)
// node scripts/cek-prd.mjs tulis   memperbarui tabel dan SHA256SUMS.txt
import { createHash } from 'node:crypto'; import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'
const ROOT = path.resolve(import.meta.dirname, '..'), B = path.join(ROOT, 'VerityChain_PRD_Bundle'), tulis = process.argv[2] === 'tulis', baca = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const ARTI = { done: 'Selesai', partial: 'Sebagian', 'not-built': 'Belum dibuat', excluded: 'Sengaja tidak dibuat', blocked: 'Terhalang' }
const semua = JSON.parse(baca(path.join(B, 'PRD_INDEX.json'))), salah = []
if (semua.length !== 120 || new Set(semua.map((x) => x.id)).size !== 120) salah.push('jumlah PRD bukan 120')
for (const x of semua) {
  if (!ARTI[x.status]) salah.push(`${x.id}: status tidak dikenal`)
  if (!existsSync(path.join(B, x.path)) || !baca(path.join(B, x.path)).startsWith(`# ${x.id}: `)) salah.push(`${x.id}: berkasnya tidak cocok`)
  for (const f of [...x.code, ...x.tests]) if (!existsSync(path.join(ROOT, f))) salah.push(`${x.id}: ${f} tidak ada`)
  if (x.status === 'done' && !x.code.length && !x.tests.length) salah.push(`${x.id}: selesai tanpa bukti`)
  if (x.status !== 'done' && !x.gap) salah.push(`${x.id}: kekurangannya belum ditulis`)
}
const tautan = (f) => `[${path.posix.basename(f)}](../${f})`, hitung = Object.keys(ARTI).map((k) => `| ${ARTI[k]} | ${semua.filter((x) => x.status === k).length} |`)
const isi = `# Dari PRD ke kode

Dibuat dari \`VerityChain_PRD_Bundle/PRD_INDEX.json\` dengan \`node scripts/cek-prd.mjs tulis\`. Jangan diubah langsung. CI menolak perubahan kalau kode atau uji yang disebut di sini tidak ada.

"Selesai" berarti kemampuan khusus PRD itu ada dan punya bukti. Itu **bukan** berarti semua syarat umum di [COMMON_REQUIREMENTS.md](../VerityChain_PRD_Bundle/COMMON_REQUIREMENTS.md) terpenuhi, misalnya persetujuan empat pemilik bidang.

| Keadaan | Jumlah |
|---|---|
${hitung.join('\n')}

| PRD | Prioritas | Keadaan | Kode | Bukti | Kekurangan |
|---|---|---|---|---|---|
${semua.map((x) => `| [${x.id.slice(4)}](../VerityChain_PRD_Bundle/${x.path}) ${x.title} | ${x.priority} | ${ARTI[x.status]} | ${x.code.map(tautan).join(', ')} | ${x.tests.map(tautan).join(', ')} | ${x.gap} |`).join('\n')}
`
const semuaMd = readdirSync(B, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(md|json)$/.test(f)).sort(), sums = semuaMd.map((f) => `${createHash('sha256').update(baca(path.join(B, f))).digest('hex')}  ${f}`).join('\n') + '\n'
for (const [f, s] of [[path.join(ROOT, 'docs/PRD_TRACEABILITY.md'), isi], [path.join(B, 'SHA256SUMS.txt'), sums]]) if (tulis) writeFileSync(f, s); else if (baca(f) !== s) salah.push(`${path.basename(f)} belum diperbarui, jalankan: node scripts/cek-prd.mjs tulis`)
console.log(salah.length ? salah.join('\n') : `120 PRD cocok dengan kode dan uji`); process.exit(salah.length && !tulis ? 1 : 0)
