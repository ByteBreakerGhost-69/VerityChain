import { useRef, type ClipboardEvent } from 'react'
import { date, type Course, type Field, type Subject, type Value } from './data'
import { Button } from './ui'
import { Icon } from './pixel/icons'
import { locale, src, t, ts } from './i18n'

/** Baris yang sedang diketik. Masih teks semua, supaya "3," tidak hilang di tengah mengetik. */
export type Draft = Record<string, string>
type ListType = 'courses' | 'subjects'
export const isList = (type?: Field['type']): type is ListType => type === 'courses' || type === 'subjects'
/** Skala yang paling umum. Hanya mengisi bobot saat kosong; kampus dengan skala lain tinggal mengubahnya. */
const POINT: Record<string, string> = { A: '4', 'A-': '3,7', AB: '3,5', 'B+': '3,3', B: '3', 'B-': '2,7', BC: '2,5', 'C+': '2,3', C: '2', 'C-': '1,7', CD: '1,5', 'D+': '1,3', D: '1', E: '0', F: '0' }
const COLS: Record<ListType, string[]> = { courses: ['code', 'name', 'credits', 'grade', 'point'], subjects: ['name', 'score'] }
const head = (k: string) => ({ code: t('Kode'), name: t('Mata kuliah'), credits: t('SKS'), grade: t('Nilai'), point: t('Bobot'), score: t('Nilai') })[k]!
const num = (s = '') => (/^\d{1,3}([.,]\d{1,2})?$/.test(s.trim()) ? Number(s.trim().replace(',', '.')) : NaN)
const show = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 2 })

function toRow(type: ListType, d: Draft): Course | Subject | null {
  const name = (d.name ?? '').trim()
  if (type === 'subjects') { const score = num(d.score); return name && score >= 0 && score <= 100 ? { name, score } : null }
  const credits = num(d.credits), point = num(d.point), grade = (d.grade ?? '').trim(), code = (d.code ?? '').trim()
  return name && grade && credits >= 0 && credits <= 60 && point >= 0 && point <= 4 ? { ...(code && { code }), name, credits, grade, point } : null
}
const empty = (d: Draft) => Object.values(d).every((v) => !v.trim())
/** Baris kosong diabaikan. `bad` berisi nomor baris yang belum lengkap. */
export function readRows(type: ListType, drafts: Draft[] = []) {
  const rows: (Course | Subject)[] = [], bad: number[] = []
  drafts.forEach((d, i) => { if (empty(d)) return; const r = toRow(type, d); if (r) rows.push(r); else bad.push(i) })
  return { rows, bad }
}
/** Sama dengan hitungan server: dalam perseratus, SKS sebagai bobot. */
export function average(rows: (Course | Subject)[]) {
  let sum = 0, w = 0
  for (const r of rows) { const c = 'credits' in r ? Math.round(r.credits * 100) : 100; sum += c * Math.round(('point' in r ? r.point : r.score) * 100); w += c }
  return w ? Math.round(sum / w) : null
}
export const averageText = (n: number) => (n / 100).toFixed(2).replace('.', ',')
export const averageKey = (type: ListType) => (type === 'courses' ? 'ipk' : 'rata_rata')
export const averageOk = (rows: (Course | Subject)[], typed: string) => { const want = average(rows), got = num(typed); return want !== null && Math.abs(want - Math.round(got * 100)) <= 1 }

/** Tempelan dari Excel atau Google Sheets: kolom dipisah tab. Baris judul dan kolom nomor urut dikenali sendiri. */
export function parseSheet(type: ListType, text: string): Draft[] {
  return text.replace(/\r/g, '').split('\n').filter((l) => l.trim()).flatMap((l, i): Draft[] => {
    let c = l.split('\t').map((x) => x.trim())
    if (type === 'subjects') { if (c.length > 2 && /^\d+\.?$/.test(c[0])) c = c.slice(1); return i === 0 && Number.isNaN(num(c[1])) ? [] : [{ name: c[0] ?? '', score: c[1] ?? '' }] }
    if (/^\d+\.?$/.test(c[0]) && !Number.isNaN(num(c[3])) && Number.isNaN(num(c[2]))) c = c.slice(1)
    if (Number.isNaN(num(c[2])) && !Number.isNaN(num(c[1]))) c = ['', ...c]
    if (i === 0 && Number.isNaN(num(c[2]))) return []
    const grade = (c[3] ?? '').toUpperCase(); return [{ code: c[0] ?? '', name: c[1] ?? '', credits: c[2] ?? '', grade, point: c[4] || POINT[grade] || '' }]
  })
}

export function GradeEditor({ type, label, rows, error, onChange }: { type: ListType; label: string; rows: Draft[]; error?: string; onChange: (r: Draft[]) => void }) {
  const list = rows.length ? rows : [{}], bad = error ? readRows(type, list).bad : [], box = useRef<HTMLDivElement>(null), { rows: good } = readRows(type, list)
  const set = (i: number, k: string, v: string) => onChange(list.map((r, j) => { if (j !== i) return r; const n = { ...r, [k]: v }; if (k === 'grade') { const g = v.trim().toUpperCase(), old = POINT[(r.grade ?? '').trim().toUpperCase()]; if (POINT[g] && (!r.point || r.point === old)) n.point = POINT[g] } return n }))
  const paste = (i: number) => (e: ClipboardEvent) => { const s = e.clipboardData.getData('text'); if (!/\t/.test(s)) return; e.preventDefault(); const more = parseSheet(type, s); if (more.length) onChange([...list.slice(0, i), ...more, ...list.slice(i).filter((r) => !empty(r))].slice(0, 120)) }
  const add = () => { onChange([...list, {}]); setTimeout(() => box.current?.querySelector<HTMLInputElement>('.grade-row:last-of-type input')?.focus()) }
  return (
    <fieldset className={'grade-edit ' + type + (error ? ' has-error' : '')} ref={box as never}><legend>{label}</legend><p className="hint">{t('Ketik satu per satu, atau salin kolomnya dari Excel atau Google Sheets lalu tempel di baris mana pun.')}</p>
      <div className="grade-head" aria-hidden>{COLS[type].map((k) => <span key={k}>{type === 'subjects' && k === 'name' ? t('Mata pelajaran') : head(k)}</span>)}</div>
      {list.map((r, i) => <div key={i} className="grade-row">{COLS[type].map((k) => <input key={k} className={'g-' + k} aria-label={t('{0}, baris {1}', type === 'subjects' && k === 'name' ? t('Mata pelajaran') : head(k), i + 1)} aria-invalid={bad.includes(i) && !(r[k] ?? '').trim() && k !== 'code' ? true : undefined} placeholder={type === 'subjects' && k === 'name' ? t('Mata pelajaran') : head(k)} inputMode={k === 'name' || k === 'code' || k === 'grade' ? undefined : 'decimal'} autoComplete="off" value={r[k] ?? ''} onPaste={paste(i)} onChange={(e) => set(i, k, e.target.value)} />)}
        <button type="button" className="iconbtn sm" aria-label={t('Hapus baris {0}', i + 1)} disabled={list.length === 1 && empty(r)} onClick={() => onChange(list.filter((_, j) => j !== i))}><Icon n="trash" s={14} /></button></div>)}
      <div className="grade-foot"><Button small icon="plus" disabled={list.length >= 120} onClick={add}>{t('Tambah baris')}</Button>{good.length > 0 && <span>{summary(good)}</span>}</div>
      {error && <p className="err" role="alert"><Icon n="x" s={12} />{bad.length ? t('Baris {0} belum lengkap atau di luar rentang.', bad.map((i) => i + 1).join(', ')) : ts(error)}</p>}</fieldset>
  )
}
export const summary = (rows: (Course | Subject)[]) => (rows.length && 'credits' in rows[0] ? t('{0} mata kuliah, {1} SKS', rows.length, show(rows.reduce((n, r) => n + ('credits' in r ? r.credits : 0), 0))) : t('{0} mata pelajaran', rows.length))

/** Nilai klaim untuk dibaca orang. Daftar nilai diringkas; tabelnya ditampilkan terpisah. */
export const claimText = (value: Value, type?: Field['type']) => (Array.isArray(value) ? summary(value) : type === 'date' && /^\d{4}-\d\d-\d\d$/.test(value) ? date(value + 'T12:00') : value)
export const GradeTable = ({ label, rows }: { label: string; rows: (Course | Subject)[] }) => {
  const courses = 'credits' in rows[0], code = rows.some((r) => 'code' in r && r.code)
  return <div className="grades" tabIndex={0} role="region" aria-label={label}><table><thead><tr>{code && <th>{t('Kode')}</th>}<th>{courses ? t('Mata kuliah') : t('Mata pelajaran')}</th>{courses && <th className="n">{t('SKS')}</th>}<th className="n">{t('Nilai')}</th>{courses && <th className="n">{t('Bobot')}</th>}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{code && <td><code>{'code' in r ? r.code : ''}</code></td>}<td>{r.name}</td>{'credits' in r ? <><td className="n">{show(r.credits)}</td><td className="n"><b>{r.grade}</b></td><td className="n">{show(r.point)}</td></> : <td className="n"><b>{show(r.score)}</b></td>}</tr>)}</tbody></table></div>
}
/** Supaya tidak ada yang mengira kredensial ini menggantikan dokumen aslinya. */
export const Pendamping = ({ kind }: { kind?: string }) => (kind ? <p className="notice st-suspended" role="note"><Icon n="scroll" s={20} /><span>{kind === 'ijazah' ? t('Ini salinan digital yang mendampingi ijazah. Yang sah menurut peraturan tetap ijazah aslinya, dengan tanda tangan basah atau elektronik tersertifikasi.') : t('Ini salinan digital yang mendampingi transkrip. Yang sah menurut peraturan tetap transkrip aslinya, dengan tanda tangan basah atau elektronik tersertifikasi.')}</span></p> : null)
export const TYPE_ERROR = src('Ada baris nilai yang belum lengkap atau di luar rentang.')
