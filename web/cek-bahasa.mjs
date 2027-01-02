// Memastikan setiap kalimat di antarmuka dan pesan server punya terjemahan Inggris dan Mandarin, dengan isian yang sama.
import { readdirSync, readFileSync } from 'node:fs'; import path from 'node:path'
const SRC = path.join(import.meta.dirname, 'src'), SERVER = path.join(import.meta.dirname, '../server/src'), baca = (d) => readdirSync(d, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/bahasa/.test(f)).map((f) => [f, readFileSync(path.join(d, f), 'utf8')])
const kamus = Object.fromEntries(await Promise.all(['en', 'zh'].map(async (l) => [l, (await import('./src/bahasa/' + l + '.ts')).default])))
const kunci = new Map(), S = /(?:'((?:[^'\\]|\\.)*)')/.source, buka = (s) => s.replace(/\\(.)/g, '$1')
for (const [f, s] of baca(SRC)) for (const m of s.matchAll(new RegExp('\\b(?:tn?|src)\\(' + S, 'g'))) kunci.set(buka(m[1]), 'web/' + f)
for (const [f, s] of baca(SERVER)) { if (/cli|main|config|chain/.test(f)) continue; for (const m of s.matchAll(new RegExp("(?:new Fail\\(\\d+, '\\w+', |action: (?:\\w+(?: === '\\w+')? \\? )?|message: |min\\(\\d+, |max\\(\\d+, |z\\.email\\(|literal\\(\\w+, )" + S, 'g'))) kunci.set(buka(m[1]), 'server/' + f) }
for (const a of ['Lamaran kerja', 'Pendaftaran studi', 'Akses lokasi kerja']) kunci.set(a, 'web/pages/Detail.tsx')
let salah = 0; const isian = (s) => (s.match(/\{\d\}/g) ?? []).sort().join()
for (const [k, f] of kunci) for (const l of ['en', 'zh']) { const v = kamus[l][k]; if (v === undefined || (!v && k)) { salah++; console.log(`BELUM ADA ${l}: ${k}  (${f})`) } else if (isian(v) !== isian(k)) { salah++; console.log(`ISIAN BEDA ${l}: ${k}`) } }
for (const k of Object.keys(kamus.en)) if (!(k in kamus.zh)) { salah++; console.log('TIDAK SAMA', k) }
console.log(salah ? `${salah} terjemahan bermasalah` : `${kunci.size} kalimat lengkap dalam tiga bahasa`); process.exit(salah ? 1 : 0)
