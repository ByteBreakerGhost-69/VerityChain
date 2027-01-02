import { createApp } from '../src/app.ts'
import { config } from '../src/config.ts'
import { openDb } from '../src/db.ts'
import { TERMS } from '../src/ketentuan.ts'
import { sendQueued, testInbox } from '../src/mail.ts'
import { checkpoint } from '../src/log.ts'

export const PW = 'Kapal-Senja-2048'
export async function world() {
  const db = await openDb(process.env.UJI_PG ? 'auto' : 'memory'), app = createApp(db)
  const client = () => {
    let cookie = ''
    const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const r = await app.request(path.startsWith('/') && !path.startsWith('/api') && /^\/(status|log|vct|issuers|\.well-known|healthz|readyz)/.test(path) ? path : '/api' + path, {
        method, headers: { ...(method !== 'GET' && { origin: config.origin, 'content-type': 'application/json' }), ...(cookie && { cookie }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
      })
      const set = r.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0]
      const text = await r.text()
      let data: any = text
      try { data = JSON.parse(text) } catch { /* bukan JSON */ }
      return { status: r.status, data, headers: r.headers }
    }
    return { get: (p: string) => call('GET', p), post: (p: string, b: unknown = {}, h?: Record<string, string>) => call('POST', p, b, h), del: (p: string) => call('DELETE', p), raw: call, cookie: () => cookie, setCookie: (v: string) => { cookie = v } }
  }
  const mail = async (to: string) => { await sendQueued(db); return testInbox.filter((m) => m.to === to).at(-1) }
  const token = async (to: string) => (await mail(to))!.text.match(/token=([\w-]+)/)![1]
  const signUp = async (email: string, name: string) => {
    const c = client()
    await db.q('delete from rate_limits') // semua klien uji berbagi satu alamat IP
    await c.post('/auth/register', { email, name, password: PW, terms: TERMS })
    const r = await c.post('/auth/verify', { token: await token(email), password: PW })
    if (r.status !== 200) throw new Error(JSON.stringify(r.data))
    return c
  }
  const FIELDS = [{ key: 'nama', label: 'Nama lengkap', required: true, sensitive: true, sample: '' }, { key: 'bidang', label: 'Bidang', required: true, sensitive: false, sample: '' }, { key: 'skor', label: 'Skor', required: false, sensitive: true, sample: '' }]
  /** Penerbit siap pakai: admin, organisasi yang disetujui, dan satu templat uji. */
  const issuer = async (tag: string, months: number | null = 12) => {
    const c = await signUp(`admin@${tag}.id`, 'Admin ' + tag), { data: o } = await c.post('/orgs', { name: 'Lembaga ' + tag })
    const boss = await signUp(`platform@${tag}.id`, 'Pengelola'); await db.q('update users set platform_admin = true where email = $1', [`platform@${tag}.id`])
    const ok = await boss.post(`/admin/orgs/${o.id}/state`, { state: 'terverifikasi', reason: 'Dokumen lengkap' })
    if (ok.status !== 200) throw new Error(JSON.stringify(ok.data))
    const { data: t } = await c.post(`/orgs/${o.id}/templates`, { name: 'Sertifikat Uji', months, fields: FIELDS })
    let n = 0
    const give = (email: string, values: Record<string, string> = { nama: 'Nara Wibisana', bidang: 'Pengelasan', skor: '88' }, key = `kunci-uji-${tag}-${++n}-00000000`) => c.post(`/orgs/${o.id}/credentials`, { templateId: t.id, email, values }, { 'idempotency-key': key })
    return { c, boss, org: o.id as string, template: t, give }
  }
  return { db, app, client, mail, token, signUp, issuer, seal: () => checkpoint(db), FIELDS }
}
