import { z } from 'zod'

/** Jenis isian klaim. Tanpa jenis berarti teks, seperti semua templat lama. */
export const TYPES = ['text', 'date', 'courses', 'subjects'] as const
export type Type = (typeof TYPES)[number]
const name = z.string().trim().min(1).max(160), two = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6
/** Mata kuliah. Bobot ikut ditulis karena skala huruf berbeda di tiap perguruan tinggi. */
const Course = z.strictObject({ code: z.string().trim().max(20).optional(), name, credits: z.number().min(0).max(60).refine(two), grade: z.string().trim().min(1).max(6), point: z.number().min(0).max(4).refine(two) })
const Subject = z.strictObject({ name, score: z.number().min(0).max(100).refine(two) })
export type Row = z.output<typeof Course> | z.output<typeof Subject>
export type Value = string | Row[]
export const isList = (t?: Type) => t === 'courses' || t === 'subjects'

/** Rata-rata dalam perseratus, dihitung dengan bilangan bulat supaya 3,125 tidak berubah karena pembulatan komputer. */
export function average(rows: Row[]) {
  let sum = 0, weight = 0
  for (const r of rows) { const w = 'credits' in r ? Math.round(r.credits * 100) : 100; sum += w * Math.round(('point' in r ? r.point : r.score) * 100); weight += w }
  return weight ? Math.round(sum / weight) : null
}
/** Rapikan dan periksa satu isian. Kosong dikembalikan sebagai null. */
export function parseValue(type: Type | undefined, raw: unknown): { value: Value | null } | { message: string } {
  if (isList(type)) {
    if (raw === undefined || raw === '' || (Array.isArray(raw) && !raw.length)) return { value: null }
    const r = z.array(type === 'courses' ? Course : Subject).max(120).safeParse(raw)
    return r.success ? { value: r.data.map((x) => ({ ...x, name: x.name.normalize('NFC') })) as Row[] } : { message: 'Ada baris nilai yang belum lengkap atau di luar rentang.' }
  }
  if (raw !== undefined && typeof raw !== 'string') return { message: 'Isian ini harus berupa teks.' }
  const v = (raw ?? '').trim().normalize('NFC')
  if (v.length > 500) return { message: 'Terlalu panjang.' }
  if (v && type === 'date' && (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v)) return { message: 'Tanggal ini tidak ada di kalender.' }
  return { value: v || null }
}
/** IPK dan rata-rata yang diketik harus cocok dengan daftarnya. Selisih 0,01 dibolehkan karena sebagian kampus memotong, bukan membulatkan. */
export function checkAverage(fields: { key: string; type?: Type }[], values: Map<string, Value>): [key: string, message: string] | null {
  for (const [type, key] of [['courses', 'ipk'], ['subjects', 'rata_rata']] as const) {
    const list = fields.find((f) => f.type === type), rows = list && values.get(list.key), typed = values.get(key)
    if (!Array.isArray(rows) || typeof typed !== 'string') continue
    const want = average(rows), got = /^\d{1,3}([.,]\d{1,2})?$/.test(typed) ? Math.round(Number(typed.replace(',', '.')) * 100) : null
    if (want === null || got === null || Math.abs(want - got) > 1) return [key, 'Angka ini tidak cocok dengan daftar nilainya.']
  }
  return null
}
/** Isi klaim dari luar: teks, atau daftar berisi objek datar. Kunci `_sd` dan `...` di dalamnya berarti klaim bersarang, yang tidak kami dukung. */
export const isValue = (v: unknown): v is Value => typeof v === 'string' || (Array.isArray(v) && v.length <= 200 && v.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r) && Object.entries(r).every(([k, x]) => k !== '_sd' && k !== '...' && (typeof x === 'string' || typeof x === 'number'))))
