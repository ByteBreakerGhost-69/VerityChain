import type { ReactNode } from 'react'

/** Teks sumber berbahasa Indonesia sekaligus menjadi kunci terjemahan. `npm run check:bahasa` memastikan tidak ada yang terlewat. */
export type Lang = 'id' | 'en' | 'zh'
export const LANGS: [Lang, string, string][] = [['id', 'ID', 'Bahasa Indonesia'], ['en', 'EN', 'English'], ['zh', '中', '简体中文']]
/** Lokasi dibaca dari zona waktu perangkat: tanpa melacak IP, tanpa izin lokasi, dan tanpa pihak ketiga. */
const TEMPAT: Record<string, Lang> = { 'Asia/Jakarta': 'id', 'Asia/Pontianak': 'id', 'Asia/Makassar': 'id', 'Asia/Ujung_Pandang': 'id', 'Asia/Jayapura': 'id', 'Asia/Shanghai': 'zh', 'Asia/Chongqing': 'zh', 'Asia/Chungking': 'zh', 'Asia/Harbin': 'zh', 'Asia/Urumqi': 'zh', 'Asia/Kashgar': 'zh', PRC: 'zh' }
/** Indonesia memakai bahasa Indonesia, Tiongkok memakai Mandarin, selain itu Inggris. Pilihan orangnya sendiri selalu menang. */
const pick = (): Lang => {
  try { const v = localStorage.getItem('vc.lang'); if (v === 'id' || v === 'en' || v === 'zh') return v } catch { /* penyimpanan diblokir */ }
  return TEMPAT[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? 'en'
}
export const lang = pick()
export const LOCALE = { id: 'id-ID', en: 'en-GB', zh: 'zh-CN' }[lang]
let D: Record<string, string> = {}
/** Dijalankan sebelum modul lain dimuat, supaya konstanta di tingkat modul sudah diterjemahkan. */
export async function initLang() {
  if (lang === 'en') D = (await import('./bahasa/en')).default
  if (lang === 'zh') D = (await import('./bahasa/zh')).default
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
  document.querySelector('meta[name=description]')?.setAttribute('content', t('Terbitkan, simpan, dan periksa kredensial digital tanpa membuka data pribadi yang tidak perlu.'))
}
/** Ganti bahasa lalu muat ulang; alamat, sesi, dan draf tetap sama. */
export function setLang(l: Lang) { try { localStorage.setItem('vc.lang', l) } catch { /* penyimpanan diblokir */ } location.reload() }

const fill = (s: string, a: unknown[]) => s.replace(/\{(\d)\}/g, (_, i) => (a[+i] === false ? '' : String(a[+i] ?? '')))
export const t = (s: string, ...a: unknown[]) => fill(D[s] ?? s, a)
/** Seperti t(), tetapi isiannya boleh berupa elemen. */
export const tn = (s: string, ...a: ReactNode[]): ReactNode[] => (D[s] ?? s).split(/(\{\d\})/).map((x) => { const m = x.match(/^\{(\d)\}$/); return m ? a[+m[1]] : x })

let patterns: [RegExp, string][] | undefined
/** Pesan dari server selalu berbahasa Indonesia, kadang dengan isian, misalnya "Nama lengkap wajib diisi." */
export function ts(s: string): string {
  if (lang === 'id' || D[s]) return D[s] ?? s
  patterns ??= ['{0} wajib diisi.', '{0} tidak ditemukan.', '{0} terlalu panjang.'].map((k) => [new RegExp('^' + k.replace(/[.]/g, '\\.').replace('{0}', '(.+)') + '$'), k])
  for (const [r, k] of patterns) { const m = s.match(r); if (m) return t(k, D[m[1]] ?? m[1]) }
  return s
}
/** Nama samaran di jejak audit: "Admin 19BC6C". Kode setelah perannya tidak diubah. */
export const actor = (s: string) => s.replace(/^(Admin|Petugas|Auditor|Pemegang|Pengelola|Operator server)(?= |$)/, (x) => t(x))
