export type Status = 'active' | 'suspended' | 'revoked' | 'expired'
export type Result = 'valid' | 'revoked' | 'expired' | 'suspended' | 'tampered' | 'unknown' | 'malformed' | 'unavailable'
export type Role = 'penerbit' | 'pemegang' | 'pengelola'

export type Field = { key: string; label: string; required: boolean; sensitive: boolean; sample: string }
export type Template = { id: string; version: number; name: string; note: string; fields: Field[]; months: number | null }
export type Ev = { at: string; kind: 'issued' | 'logged' | 'anchored' | 'suspended' | 'revoked' | 'reactivated'; reason: string; ref: string | null }
export type Claim = { key: string; label: string; value: string | null; sensitive: boolean }
export type Credential = {
  id: string; title: string; issuer: string; subject: string; email?: string; templateId: string; claims: Claim[]
  issuedAt: string; expiresAt: string | null; status: Status; anchored: boolean; events: Ev[]
}
export type Presentation = { id: string; code: string; credentialId: string; audience: string; purpose: string; keys: string[]; createdAt: string; expiresAt: string; withdrawn: boolean; checks: number }
export type Audit = { id: string; at: string; actor: string; action: string; target: string; ok: boolean }
export type OrgState = 'ditinjau' | 'terverifikasi' | 'dibekukan' | 'ditolak'
export type Issuer = { id: string; name: string; slug: string; website: string; key: string | null; state: OrgState; reviewAt: string | null; createdAt: string; contact: string; contactEmail: string; issued: number }
export type ChainInfo = { network: string; chainId: number; contract: string; contractUrl: string | null; writer: string; balance: string; error: string; checkedAt: string | null; waiting: number; pending: boolean; last: { size: number; at: string; url: string | null; tx: string } | null }
export type OrgRole = 'admin' | 'petugas' | 'auditor'
export type Me = { id: string; email: string; name: string; platformAdmin: boolean; orgs: { id: string; name: string; slug: string; state: OrgState; role: OrgRole }[] }
export type DB = { credentials: Credential[]; templates: Template[]; presentations: Presentation[]; audit: Audit[]; issuers: Issuer[]; more: boolean }
export type Check = { key: 'signature' | 'content' | 'log' | 'chain' | 'status'; ok: boolean | null }
export type Verdict = {
  result: Result; checkedAt: string; code?: string; issuer?: string; title?: string; issuedAt?: string; expiresAt?: string | null
  chain?: { network: string; at: string; url: string | null; proof?: Record<string, unknown> }
  audience?: string; purpose?: string; checks?: Check[]; claims?: { key: string; label: string; value: string | null }[]
}

const fmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtT = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const date = (s: string) => fmt.format(new Date(s))
export const dateTime = (s: string) => fmtT.format(new Date(s))

export const STATUS: Record<Status, string> = { active: 'Aktif', suspended: 'Ditangguhkan', revoked: 'Dicabut', expired: 'Kedaluwarsa' }
export const ROLE: Record<Role, { name: string; home: string }> = {
  penerbit: { name: 'Penerbit', home: '/penerbit' }, pemegang: { name: 'Pemegang', home: '/dompet' }, pengelola: { name: 'Pengelola', home: '/admin' },
}
export const ORG_ROLE: Record<OrgRole, string> = { admin: 'Admin', petugas: 'Petugas', auditor: 'Auditor' }
export const ORG_STATE: Record<OrgState, string> = { ditinjau: 'Sedang ditinjau', terverifikasi: 'Terverifikasi', dibekukan: 'Dibekukan', ditolak: 'Ditolak' }
export const EVENT: Record<Ev['kind'], [string, string]> = {
  issued: ['Ditandatangani penerbit', 'Isi kredensial dikunci dengan kunci penerbit, lalu dikirim ke pemegang.'],
  logged: ['Sidik dicatat di log terbuka', 'Hanya sidik digital yang dicatat. Nama dan isi klaim tidak ikut.'],
  anchored: ['Sidik tercatat di blockchain', 'Akar log yang mencakup sidik ini ada di kontrak publik dan tidak bisa diubah siapa pun.'],
  suspended: ['Ditangguhkan penerbit', ''], revoked: ['Dicabut penerbit', ''], reactivated: ['Diaktifkan kembali', ''],
}
export const CHECKS: Record<Check['key'], [ok: string, bad: string, wait: string]> = {
  signature: ['Tanda tangan penerbit sah', 'Tanda tangan penerbit tidak sah', ''],
  content: ['Isinya tidak berubah sejak diterbitkan', 'Isinya tidak sama dengan yang ditandatangani', ''],
  log: ['Sidiknya tercatat di log terbuka', 'Sidiknya tidak cocok dengan log terbuka', 'Sidiknya sedang menunggu dicatat di log'],
  chain: ['Sidiknya tercatat di blockchain', 'Sidiknya tidak cocok dengan blockchain', 'Catatan blockchain masih menunggu atau belum bisa dibaca'],
  status: ['Statusnya aktif saat diperiksa', 'Statusnya tidak aktif', 'Statusnya belum bisa dipastikan'],
}
export const RESULTS: Record<Result, { title: string; body: string; next: string }> = {
  valid: { title: 'Bukti cocok dan masih berlaku', body: 'Tanda tangan penerbit cocok, isinya tidak berubah, dan statusnya aktif saat diperiksa.', next: 'Cocokkan identitas orang di depanmu dengan cara lain. Hasil ini tidak memeriksa siapa yang membawanya.' },
  revoked: { title: 'Dicabut oleh penerbit', body: 'Kredensial ini pernah diterbitkan, lalu ditarik. Jangan dipakai sebagai bukti.', next: 'Minta pemegang menghubungi penerbit untuk mengetahui alasan atau penggantinya.' },
  expired: { title: 'Masa berlakunya sudah lewat', body: 'Isinya asli dan tidak berubah, tetapi tanggal berlakunya sudah habis.', next: 'Minta versi yang sudah diperbarui dari pemegang.' },
  suspended: { title: 'Ditangguhkan sementara', body: 'Penerbit sedang meninjau kredensial ini. Statusnya bisa kembali aktif atau dicabut.', next: 'Tunda keputusan, lalu periksa lagi setelah penerbit selesai meninjau.' },
  tampered: { title: 'Tanda tangan tidak cocok', body: 'Catatannya tidak sama dengan yang ditandatangani penerbit, atau kunci penerbitnya sudah tidak dipercaya.', next: 'Jangan dipakai sebagai bukti. Hubungi penerbit melalui kontak resminya.' },
  unknown: { title: 'Kode tidak ditemukan', body: 'Format kodenya benar, tetapi kodenya tidak ada, sudah berakhir, atau aksesnya sudah ditarik.', next: 'Periksa ulang setiap huruf, atau minta pemegang membagikan kode baru.' },
  malformed: { title: 'Kode tidak bisa dibaca', body: 'Kode kredensial berbentuk VC-XXXX-XXXX. Kode bukti berbentuk PR-XXXX-XXXX-XXXX.', next: 'Salin ulang kode dari pemegang tanpa spasi tambahan.' },
  unavailable: { title: 'Status belum bisa dipastikan', body: 'Status terbaru tidak dapat diambil, atau penerbitnya sedang dibekukan. Ini bukan berarti kredensialnya palsu.', next: 'Coba lagi nanti. Jangan menyimpulkan apa pun sebelum statusnya keluar.' },
}
export const statusOf = (c: Credential): Status => (c.status === 'active' && c.expiresAt && new Date(c.expiresAt) < new Date() ? 'expired' : c.status)

/** Ilustrasi untuk beranda. Orang dan lembaganya karangan. */
export const CONTOH: Credential = {
  id: 'VC-7K2M-Q9PX', title: 'Sertifikat Kompetensi', issuer: 'Akademi Teluk Senja', subject: 'Nara Wibisana', templateId: '', status: 'active', anchored: true, events: [], issuedAt: '2026-09-27T03:00:00Z', expiresAt: '2028-09-27T03:00:00Z',
  claims: [
    { key: 'nama', label: 'Nama lengkap', value: 'Nara Wibisana', sensitive: true }, { key: 'bidang', label: 'Bidang keahlian', value: 'Pengelasan bawah air', sensitive: false },
    { key: 'tingkat', label: 'Tingkat', value: 'Madya', sensitive: false }, { key: 'skor', label: 'Skor ujian', value: '88', sensitive: true }, { key: 'nomor', label: 'Nomor peserta', value: '2204-118', sensitive: true },
  ],
}
