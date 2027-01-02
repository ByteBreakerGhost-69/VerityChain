import type { Field, Template } from './data'
import { live, t } from './i18n'

/**
 * Templat pendamping dokumen pendidikan. Susunannya mengikuti isi minimum di
 * Permendikbudristek 50/2024 (Pasal 3 dan 5) dan 58/2024 (Pasal 3 dan 4).
 * Nama klaim sengaja tidak diterjemahkan: aturan itu mewajibkan dokumennya berbahasa Indonesia.
 * Nama lembaga dan lambangnya sudah tercetak dari penerbitnya, jadi tidak menjadi klaim.
 */
type Row = [key: string, label: string, sample?: string, type?: Field['type'], open?: boolean, optional?: boolean]
const fields = (rows: Row[]): Field[] => rows.map(([key, label, sample = '', type, open, optional]) => ({ key, label, required: !optional, sensitive: !open, sample, ...(type && { type }) }))
const DIRI: Row[] = [['nama', 'Nama lengkap'], ['tempat_lahir', 'Tempat lahir'], ['tanggal_lahir', 'Tanggal lahir', '', 'date']]
const PRODI: Row[] = [['program', 'Program pendidikan', 'Sarjana', undefined, true], ['program_studi', 'Program studi', 'Teknik Informatika', undefined, true], ['kode_prodi', 'Nomor pokok program studi', '', undefined, true], ['kode_pt', 'Nomor pokok perguruan tinggi', '', undefined, true]]
const TERBIT = (jabatan: string): Row[] => [['tempat_terbit', 'Tempat penerbitan dokumen asli', '', undefined, true], ['tanggal_terbit', 'Tanggal penerbitan dokumen asli', '', 'date', true], ['penanda_tangan', 'Penanda tangan dokumen asli', '', undefined, true], ['jabatan', 'Jabatan penanda tangan', jabatan, undefined, true]]
type Preset = { id: string; title: string; about: string; make: Omit<Template, 'id' | 'version'> }
const make = (name: string, note: string, kind: Template['kind'], rows: Row[]) => ({ name, note, kind, months: null, fields: fields(rows) })
export const PRESETS = live((): Preset[] => [
  { id: 'ijazah-pt', title: t('Ijazah perguruan tinggi'), about: t('Program studi, gelar, dan tanggal lulus.'), make: make('Salinan digital ijazah', 'Perguruan tinggi, menurut Permendikbudristek 50/2024', 'ijazah', [['nomor_ijazah', 'Nomor ijazah nasional'], ...DIRI, ['nim', 'Nomor induk mahasiswa'], ...PRODI, ['gelar', 'Gelar dan singkatannya', 'Sarjana Komputer (S.Kom.)', undefined, true], ['tanggal_lulus', 'Tanggal kelulusan', '', 'date', true], ...TERBIT('Rektor')]) },
  { id: 'transkrip-pt', title: t('Transkrip perguruan tinggi'), about: t('Daftar mata kuliah dengan SKS, dan IPK yang dicocokkan otomatis.'), make: make('Salinan digital transkrip nilai', 'Perguruan tinggi, menurut Permendikbudristek 50/2024', 'transkrip', [['nomor_transkrip', 'Nomor transkrip nilai'], ...DIRI, ['nim', 'Nomor induk mahasiswa'], ...PRODI, ['daftar_nilai', 'Daftar mata kuliah', '', 'courses'], ['ipk', 'Indeks prestasi kumulatif', '3,52', undefined, true], ...TERBIT('Dekan')]) },
  { id: 'ijazah-sekolah', title: t('Ijazah sekolah'), about: t('SD sampai SMA dan SMK. Foto pemilik tetap hanya ada di ijazah aslinya.'), make: make('Salinan digital ijazah', 'Sekolah, menurut Permendikbudristek 58/2024', 'ijazah', [['nomor_ijazah', 'Nomor ijazah nasional'], ...DIRI, ['nisn', 'Nomor induk siswa nasional'], ['npsn', 'Nomor pokok sekolah nasional', '', undefined, true], ['pernyataan', 'Pernyataan kelulusan', 'Lulus dari satuan pendidikan', undefined, true], ['nomor_keputusan', 'Nomor keputusan kelulusan'], ['tanggal_lulus', 'Tanggal kelulusan', '', 'date', true], ...TERBIT('Kepala sekolah')]) },
  { id: 'transkrip-sekolah', title: t('Transkrip sekolah'), about: t('Daftar mata pelajaran dan nilainya.'), make: make('Salinan digital transkrip nilai', 'Sekolah, menurut Permendikbudristek 58/2024', 'transkrip', [['nomor_transkrip', 'Nomor transkrip nilai'], ...DIRI, ['nisn', 'Nomor induk siswa nasional'], ['npsn', 'Nomor pokok sekolah nasional', '', undefined, true], ['nomor_ijazah', 'Nomor ijazah nasional'], ['tanggal_lulus', 'Tanggal kelulusan', '', 'date', true], ['daftar_nilai', 'Daftar mata pelajaran', '', 'subjects'], ['rata_rata', 'Rata-rata nilai', '88,25', undefined, true, true], ...TERBIT('Kepala sekolah')]) },
])
