import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { config, PROD, TEST } from './config.ts'
import { Busy } from './crypto.ts'
import type { Db } from './db.ts'
import { type Env, Fail } from './http.ts'
import { adminRoutes } from './routes/admin.ts'
import { authRoutes, loadUser } from './routes/auth.ts'
import { TERMS } from './ketentuan.ts'
import { oid4vciRoutes } from './routes/oid4vci.ts'
import { orgRoutes } from './routes/orgs.ts'
import { publicRoutes, verifyRoute } from './routes/public.ts'
import { walletRoutes } from './routes/wallet.ts'
import { securityTxt, site } from './situs.ts'

const log = (o: Record<string, unknown>) => { if (!TEST) console.log(JSON.stringify({ at: new Date().toISOString(), ...o })) }
const DIST = path.resolve(import.meta.dirname, '../../web/dist')

/** `settle` menyelesaikan pekerjaan latar di akhir permintaan; hanya dipakai dengan INLINE_JOBS. */
export function createApp(db: Db, settle?: (limit: number) => Promise<void>) {
  const app = new Hono<Env>()
  app.use(async (c, next) => {
    const t = performance.now(), rid = randomUUID()
    c.set('rid', rid); c.set('user', null)
    await next()
    c.header('x-request-id', rid); c.header('x-content-type-options', 'nosniff'); c.header('referrer-policy', 'no-referrer'); c.header('x-frame-options', 'DENY'); c.header('cross-origin-opener-policy', 'same-origin'); c.header('permissions-policy', 'camera=(), microphone=(), geolocation=()')
    // Gaya sebaris dipakai React untuk posisi animasi; skrip sebaris tetap dilarang
    c.header('content-security-policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    if (PROD) c.header('strict-transport-security', 'max-age=31536000; includeSubDomains')
    // Hanya pola rute yang dicatat: alamat asli bisa memuat kode kredensial
    if (c.req.path.startsWith('/api')) log({ level: c.res.status >= 500 ? 'error' : 'info', rid, method: c.req.method, route: c.req.path.replace(/(VC|PR|RQ)-[\w-]+/g, ':kode').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ':id'), status: c.res.status, ms: Math.round(performance.now() - t) })
  })
  app.get('/healthz', (c) => c.json({ ok: true }))
  app.get('/readyz', async (c) => { await db.q('select 1'); return c.json({ ok: true }) })

  const api = new Hono<Env>()
  api.use(bodyLimit({ maxSize: 64 * 1024, onError: () => { throw new Fail(413, 'terlalu_besar', 'Permintaan terlalu besar.') } }))
  api.use(async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      if (c.req.header('origin') !== config.origin) throw new Fail(403, 'asal_ditolak', 'Permintaan dari situs lain ditolak.')
      if (c.req.method !== 'DELETE' && !c.req.header('content-type')?.startsWith('application/json')) throw new Fail(415, 'harus_json', 'Permintaan harus berupa JSON.')
    }
    // Jawaban pendaftaran dan lupa sandi selalu selama ini, supaya lamanya mengirim surel tidak membocorkan akun mana yang ada
    const even = settle && /\/auth\/(register|forgot)$/.test(c.req.path) ? new Promise((r) => setTimeout(r, 2500)) : null
    c.set('user', await loadUser(db, c))
    await next()
    if (settle) await settle(even ? 2000 : 8000)
    await even
    c.header('cache-control', 'no-store')
  })
  api.get('/site', (c) => c.json({ ...site, signup: config.mailReady, externalWallet: config.oid4vci, terms: TERMS }))
  api.route('/auth', authRoutes(db)); api.route('/wallet', walletRoutes(db)); api.route('/verify', verifyRoute(db)); api.route('/admin', adminRoutes(db)); api.route('/', orgRoutes(db))
  app.get('/.well-known/security.txt', (c) => { const s = securityTxt(); return s ? c.text(s) : c.notFound() })
  app.route('/api', api); app.route('/', publicRoutes(db)); app.route('/', oid4vciRoutes(db, settle))
  app.all('/api/*', () => { throw new Fail(404, 'tidak_ada', 'Alamat API tidak ditemukan.') })
  if (existsSync(DIST)) {
    const root = path.relative(process.cwd(), DIST) || '.'
    // Tanggal berkas di dalam image selalu sama, jadi CDN akan menjawab "belum berubah" walau versinya sudah baru
    app.use('/*', async (c, next) => { await next(); c.res.headers.delete('last-modified') }, serveStatic({ root, onFound: (p, c) => { c.header('cache-control', p.includes('assets') ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'no-cache') } }))
  }
  app.notFound((c) => c.json({ error: { code: 'tidak_ada', message: 'Halaman tidak ditemukan.' }, id: c.get('rid') }, 404))
  app.onError((err, c) => {
    const e = err instanceof Busy ? new Fail(503, 'sibuk', 'Server sedang sibuk. Coba lagi sebentar lagi.') : err
    if (e instanceof Fail) return c.json({ error: { code: e.code, message: e.message, ...(e.fields && { fields: e.fields }) }, id: c.get('rid') }, e.status)
    console.error(JSON.stringify({ at: new Date().toISOString(), level: 'error', rid: c.get('rid'), msg: e.message, stack: PROD ? undefined : e.stack }))
    return c.json({ error: { code: 'galat_server', message: 'Ada gangguan di server. Coba lagi sebentar lagi.' }, id: c.get('rid') }, 500)
  })
  return app
}
