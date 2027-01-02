import { live, locale, t } from './i18n'
export type Status = 'active' | 'suspended' | 'revoked' | 'expired'
export type Result = 'valid' | 'revoked' | 'expired' | 'suspended' | 'tampered' | 'unknown' | 'malformed' | 'unavailable'
export type Role = 'penerbit' | 'pemegang' | 'pengelola'

export type Course = { code?: string; name: string; credits: number; grade: string; point: number }
export type Subject = { name: string; score: number }
export type Value = string | (Course | Subject)[]
export type Field = { key: string; label: string; required: boolean; sensitive: boolean; sample: string; type?: 'text' | 'date' | 'courses' | 'subjects' }
export type Template = { id: string; version: number; name: string; note: string; fields: Field[]; months: number | null; kind: '' | 'ijazah' | 'transkrip' }
export type Ev = { at: string; kind: 'issued' | 'logged' | 'anchored' | 'suspended' | 'revoked' | 'reactivated' | 'bound'; reason: string; ref: string | null }
export type Claim = { key: string; label: string; value: Value | null; type?: Field['type']; sensitive: boolean }
export type Credential = {
  id: string; title: string; issuer: string; subject: string; email?: string; templateId: string; claims: Claim[]
  issuedAt: string; expiresAt: string | null; status: Status; anchored: boolean; bound?: boolean; kind?: string; events: Ev[]
}
export type Presentation = { id: string; code: string; credentialId: string; audience: string; purpose: string; keys: string[]; createdAt: string; expiresAt: string; withdrawn: boolean; checks: number }
export type Audit = { id: string; at: string; actor: string; action: string; target: string; ok: boolean }
export type OrgState = 'ditinjau' | 'terverifikasi' | 'dibekukan' | 'ditolak'
export type Issuer = { id: string; name: string; slug: string; website: string; key: string | null; state: OrgState; reviewAt: string | null; createdAt: string; contact: string; contactEmail: string; issued: number }
export type ChainInfo = { network: string; chainId: number; contract: string; contractUrl: string | null; writer: string; balance: string; error: string; checkedAt: string | null; waiting: number; pending: boolean; last: { size: number; at: string; url: string | null; tx: string } | null }
export type OrgRole = 'admin' | 'petugas' | 'auditor'
export type Me = { id: string; email: string; name: string; platformAdmin: boolean; mfa: boolean; recoveryLeft: number; terms: boolean; orgs: { id: string; name: string; slug: string; state: OrgState; role: OrgRole }[] }
export type DB = { credentials: Credential[]; templates: Template[]; presentations: Presentation[]; audit: Audit[]; issuers: Issuer[]; more: boolean }
export type Check = { key: 'signature' | 'content' | 'log' | 'chain' | 'status' | 'holder'; ok: boolean | null }
export type Verdict = {
  result: Result; checkedAt: string; code?: string; issuer?: string; title?: string; issuedAt?: string; expiresAt?: string | null
  chain?: { network: string; at: string; url: string | null; proof?: Record<string, unknown> }
  audience?: string; purpose?: string; checks?: Check[]; kind?: string; claims?: { key: string; label: string; type?: Field['type']; value: Value | null }[]
}

const fmt = live(() => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }))
const fmtT = live(() => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))
export const date = (s: string) => fmt().format(new Date(s))
export const dateTime = (s: string) => fmtT().format(new Date(s))

export const STATUS = live((): Record<Status, string> => ({ active: t('Aktif'), suspended: t('Ditangguhkan'), revoked: t('Dicabut'), expired: t('Kedaluwarsa') }))
export const ROLE = live((): Record<Role, { name: string; home: string }> => ({
  penerbit: { name: t('Penerbit'), home: '/penerbit' }, pemegang: { name: t('Pemegang'), home: '/dompet' }, pengelola: { name: t('Pengelola'), home: '/admin' },
}))
export const ORG_ROLE = live((): Record<OrgRole, string> => ({ admin: t('Admin'), petugas: t('Petugas'), auditor: t('Auditor') }))
export const ORG_STATE = live((): Record<OrgState, string> => ({ ditinjau: t('Sedang ditinjau'), terverifikasi: t('Terverifikasi'), dibekukan: t('Dibekukan'), ditolak: t('Ditolak') }))
export const EVENT = live((): Record<Ev['kind'], [string, string]> => ({
  issued: [t('Ditandatangani penerbit'), t('Isi kredensial dikunci dengan kunci penerbit, lalu dikirim ke pemegang.')],
  logged: [t('Sidik dicatat di log terbuka'), t('Hanya sidik digital yang dicatat. Nama dan isi klaim tidak ikut.')],
  anchored: [t('Sidik tercatat di blockchain'), t('Akar log yang mencakup sidik ini ada di kontrak dan tidak bisa diubah siapa pun.')],
  suspended: [t('Ditangguhkan penerbit'), ''], revoked: [t('Dicabut penerbit'), ''], reactivated: [t('Diaktifkan kembali'), ''],
  bound: [t('Diikat ke perangkat pemegang'), t('Penerbit menandatangani ulang isi yang sama bersama kunci perangkat ini. Salinan sebelumnya tidak berlaku lagi.')],
}))
export const CHECKS = live((): Record<Check['key'], [ok: string, bad: string, wait: string]> => ({
  signature: [t('Tanda tangan penerbit sah'), t('Tanda tangan penerbit tidak sah'), ''],
  content: [t('Isinya tidak berubah sejak diterbitkan'), t('Isinya tidak sama dengan yang ditandatangani'), ''],
  log: [t('Sidiknya tercatat di log terbuka'), t('Sidiknya tidak cocok dengan log terbuka'), t('Sidiknya sedang menunggu dicatat di log')],
  chain: [t('Sidiknya tercatat di blockchain'), t('Sidiknya tidak cocok dengan blockchain'), t('Catatan blockchain masih menunggu atau belum bisa dibaca')],
  status: [t('Statusnya aktif saat diperiksa'), t('Statusnya tidak aktif'), t('Statusnya belum bisa dipastikan')],
  holder: [t('Dijawab langsung dari perangkat pemegang'), t('Bukti dari pemegang tidak cocok'), ''],
}))
export const RESULTS = live((): Record<Result, { title: string; body: string; next: string }> => ({
  valid: { title: t('Bukti cocok dan masih berlaku'), body: t('Tanda tangan penerbit cocok, isinya tidak berubah, dan statusnya aktif saat diperiksa.'), next: t('Cocokkan identitas orang di depanmu dengan cara lain. Hasil ini tidak memeriksa siapa yang membawanya.') },
  revoked: { title: t('Dicabut oleh penerbit'), body: t('Kredensial ini pernah diterbitkan, lalu ditarik. Jangan dipakai sebagai bukti.'), next: t('Minta pemegang menghubungi penerbit untuk mengetahui alasan atau penggantinya.') },
  expired: { title: t('Masa berlakunya sudah lewat'), body: t('Isinya asli dan tidak berubah, tetapi tanggal berlakunya sudah habis.'), next: t('Minta versi yang sudah diperbarui dari pemegang.') },
  suspended: { title: t('Ditangguhkan sementara'), body: t('Penerbit sedang meninjau kredensial ini. Statusnya bisa kembali aktif atau dicabut.'), next: t('Tunda keputusan, lalu periksa lagi setelah penerbit selesai meninjau.') },
  tampered: { title: t('Tanda tangan tidak cocok'), body: t('Catatannya tidak sama dengan yang ditandatangani penerbit, atau kunci penerbitnya sudah tidak dipercaya.'), next: t('Jangan dipakai sebagai bukti. Hubungi penerbit melalui kontak resminya.') },
  unknown: { title: t('Kode tidak ditemukan'), body: t('Format kodenya benar, tetapi kodenya tidak ada, sudah berakhir, atau aksesnya sudah ditarik.'), next: t('Periksa ulang setiap huruf, atau minta pemegang membagikan kode baru.') },
  malformed: { title: t('Kode tidak bisa dibaca'), body: t('Kode kredensial berbentuk VC-XXXX-XXXX. Kode bukti berbentuk PR-XXXX-XXXX-XXXX.'), next: t('Salin ulang kode dari pemegang tanpa spasi tambahan.') },
  unavailable: { title: t('Status belum bisa dipastikan'), body: t('Status terbaru tidak dapat diambil, atau penerbitnya sedang dibekukan. Ini bukan berarti kredensialnya palsu.'), next: t('Coba lagi nanti. Jangan menyimpulkan apa pun sebelum statusnya keluar.') },
}))
export const statusOf = (c: Credential): Status => (c.status === 'active' && c.expiresAt && new Date(c.expiresAt) < new Date() ? 'expired' : c.status)

/** Ilustrasi untuk beranda. Orang dan lembaganya karangan. */
export const CONTOH = live((): Credential => ({
  id: 'VC-7K2M-Q9PX', title: t('Sertifikat Kompetensi'), issuer: t('Akademi Teluk Senja'), subject: 'Nara Wibisana', templateId: '', status: 'active', anchored: true, events: [], issuedAt: '2026-09-27T03:00:00Z', expiresAt: '2028-09-27T03:00:00Z',
  claims: [
    { key: 'nama', label: t('Nama lengkap'), value: 'Nara Wibisana', sensitive: true }, { key: 'bidang', label: t('Bidang keahlian'), value: t('Pengelasan bawah air'), sensitive: false },
    { key: 'tingkat', label: t('Tingkat'), value: t('Madya'), sensitive: false }, { key: 'skor', label: t('Skor ujian'), value: '88', sensitive: true }, { key: 'nomor', label: t('Nomor peserta'), value: '2204-118', sensitive: true },
  ],
}))
/** Sama dengan perhitungan server: akhir bulan tidak melompat ke bulan berikutnya. */
export function addMonths(at: Date, n: number) {
  const d = new Date(at), day = d.getUTCDate()
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n)
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()))
  return d
}
