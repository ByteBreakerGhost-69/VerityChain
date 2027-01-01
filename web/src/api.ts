import { lang, t, ts } from './i18n'
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>
  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) { super(message); this.status = status; this.code = code; this.fields = fields }
}
/** Semua permintaan ke backend lewat sini. Cookie sesi dikirim otomatis dan tidak terbaca JavaScript. */
export async function api<T = { ok: true }>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch('/api' + path, { method, credentials: 'same-origin', signal: AbortSignal.timeout(20_000), headers: { 'x-lang': lang, ...(method === 'POST' && { 'content-type': 'application/json' }), ...headers }, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined })
  } catch { throw new ApiError(0, 'putus', t('Server tidak bisa dihubungi. Periksa koneksimu, lalu coba lagi.')) }
  const data = await r.json().catch(() => null)
  if (!r.ok || !data) throw new ApiError(r.status, data?.error?.code ?? 'galat_server', data?.error?.message ? ts(data.error.message) : t('Ada gangguan di server. Coba lagi sebentar lagi.'), data?.error?.fields && Object.fromEntries(Object.entries(data.error.fields as Record<string, string>).map(([k, v]) => [k, ts(v)])))
  return data
}
export const message = (e: unknown) => (e instanceof ApiError ? e.message : t('Terjadi kesalahan yang tidak terduga.'))
export const newKey = () => crypto.randomUUID()
