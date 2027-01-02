import type { ReactNode } from 'react'

/** Teks sumber berbahasa Indonesia sekaligus menjadi kunci terjemahan. `npm run check:bahasa` memastikan tidak ada yang terlewat. */
export type Lang = 'id' | 'en' | 'zh'
export const LANGS: [Lang, string, string][] = [['id', 'ID', 'Bahasa Indonesia'], ['en', 'EN', 'English'], ['zh', '中', '简体中文']]
/** Lokasi dibaca dari zona waktu perangkat: tanpa melacak IP, tanpa izin lokasi, dan tanpa pihak ketiga. */
const TEMPAT: Record<string, Lang> = { 'Asia/Jakarta': 'id', 'Asia/Pontianak': 'id', 'Asia/Makassar': 'id', 'Asia/Ujung_Pandang': 'id', 'Asia/Jayapura': 'id', 'Asia/Shanghai': 'zh', 'Asia/Chongqing': 'zh', 'Asia/Chungking': 'zh', 'Asia/Harbin': 'zh', 'Asia/Urumqi': 'zh', 'Asia/Kashgar': 'zh', PRC: 'zh' }
/** Indonesia memakai bahasa Indonesia, Tiongkok memakai Mandarin, selain itu Inggris. Pilihan orangnya sendiri selalu menang. */
const pick = (): Lang => {
  try { const v = localStorage.getItem('vc.lang'); if (v === 'id' || v === 'en' || v === 'zh') return v } catch { /* penyimpanan diblokir */ }
  const here = TEMPAT[Intl.DateTimeFormat().resolvedOptions().timeZone]; if (here) return here
  for (const l of navigator.languages ?? [navigator.language]) { const k = l.toLowerCase().slice(0, 2); if (k === 'id' || k === 'en' || k === 'zh') return k }
  return 'en'
}
export let lang: Lang = pick()
export const locale = () => ({ id: 'id-ID', en: 'en-GB', zh: 'zh-CN' })[lang]
let D: Record<string, string> = {}
const KAMUS = { id: async () => ({}), en: async () => (await import('./bahasa/en')).default, zh: async () => (await import('./bahasa/zh')).default } satisfies Record<Lang, () => Promise<Record<string, string>>>
async function use(l: Lang) {
  const d = await KAMUS[l]()
  D = d; lang = l
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : l
  document.querySelector('meta[name=description]')?.setAttribute('content', t('Terbitkan, simpan, dan periksa kredensial digital tanpa membuka data pribadi yang tidak perlu.'))
}
export const initLang = () => use(lang)
let redraw = () => {}
/** Dipanggil sekali oleh akar aplikasi: seluruh tampilan digambar ulang setiap bahasa berganti. */
export const onLang = (f: () => void) => { redraw = f }
let asked = 0
/** Ganti bahasa di tempat: halaman, isian, dan hasil pemeriksaan tidak hilang. false: kamusnya gagal diunduh. */
export async function setLang(l: Lang): Promise<boolean> {
  const mine = ++asked
  try { await KAMUS[l]() } catch { return false }
  if (mine !== asked) return true
  await use(l)
  try { localStorage.setItem('vc.lang', l) } catch { /* penyimpanan diblokir */ }
  redraw()
  return true
}
/** Nilai berisi terjemahan di tingkat modul. Dihitung ulang hanya saat bahasa berganti, jadi identitasnya tetap dalam satu bahasa. */
export function live<T>(make: () => T): () => T {
  let of: Lang | undefined, v: T
  return () => { if (of !== lang) { v = make(); of = lang } return v }
}
/** Penanda kalimat yang disimpan dalam bahasa sumber dan baru diterjemahkan dengan ts() saat ditampilkan, misalnya pesan kesalahan. */
export const src = (s: string) => s

const fill = (s: string, a: unknown[]) => s.replace(/\{(\d)\}/g, (_, i) => (a[+i] === false ? '' : String(a[+i] ?? '')))
export const t = (s: string, ...a: unknown[]) => fill(D[s] ?? s, a)
/** Seperti t(), tetapi isiannya boleh berupa elemen. */
export const tn = (s: string, ...a: ReactNode[]): ReactNode[] => (D[s] ?? s).split(/(\{\d\})/).map((x) => { const m = x.match(/^\{(\d)\}$/); return m ? a[+m[1]] : x })

let patterns: [RegExp, string][] | undefined
/** Pesan dari server selalu berbahasa Indonesia, kadang dengan isian, misalnya "Nama lengkap wajib diisi." */
export function ts(s: string): string {
  if (!s || lang === 'id' || D[s]) return D[s] ?? s
  patterns ??= ['{0} wajib diisi.', '{0} tidak ditemukan.', '{0} terlalu panjang.'].map((k) => [new RegExp('^' + k.replace(/[.]/g, '\\.').replace('{0}', '(.+)') + '$'), k])
  for (const [r, k] of patterns) { const m = s.match(r); if (m) return t(k, D[m[1]] ?? m[1]) }
  return s
}
/** Nama samaran di jejak audit: "Admin 19BC6C". Kode setelah perannya tidak diubah. */
export const actor = (s: string) => s.replace(/^(Admin|Petugas|Auditor|Pemegang|Pengelola|Operator server)(?= |$)/, (x) => t(x))
