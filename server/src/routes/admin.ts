import { Hono } from 'hono'
import { z } from 'zod'
import { audit } from '../audit.ts'
import { chainInfo } from '../chain.ts'
import { config } from '../config.ts'
import type { Db } from '../db.ts'
import { alias, body, confirmed, type Env, Fail, ip, notFound, platform, uuid } from '../http.ts'
import { queueMail } from '../mail.ts'
import { type Lang, SURAT } from '../surat.ts'
import { auditList, createKey } from './orgs.ts'

const ALLOWED: Record<string, string[]> = { terverifikasi: ['ditinjau', 'dibekukan', 'ditolak'], ditolak: ['ditinjau'], dibekukan: ['terverifikasi'] }
export const adminRoutes = (db: Db) => new Hono<Env>()
  .get('/orgs', async (c) => {
    platform(c)
    return c.json({ orgs: await db.q(`select o.id, o.name, o.slug, o.website, o.state, o.review_at as "reviewAt", o.created_at as "createdAt", u.name as contact, u.email as "contactEmail",
      (select kid from issuer_keys k where k.org_id = o.id and k.state = 'aktif') as key, (select count(*)::int from credentials c where c.org_id = o.id) as issued from orgs o join users u on u.id = o.created_by order by o.state = 'ditinjau' desc, o.name`) })
  })
  .post('/orgs/:id/state', async (c) => {
    const u = platform(c); confirmed(c)
    const id = uuid(c.req.param('id')), b = await body(c, z.object({ state: z.enum(['terverifikasi', 'ditolak', 'dibekukan']), reason: z.string().trim().min(5, 'Tulis alasan minimal 5 huruf.').max(300) }))
    await db.tx(async (q) => {
      const [o] = await q<{ name: string; slug: string; state: string; created_by: string; email: string; lang: Lang }>('select o.name, o.slug, o.state, o.created_by, u.email, u.lang from orgs o join users u on u.id = o.created_by where o.id = $1 for update of o', [id])
      if (!o) throw notFound('Organisasi')
      if (!ALLOWED[b.state].includes(o.state)) throw new Fail(409, 'status_terkunci', 'Perubahan status ini tidak diperbolehkan.')
      // Pemisahan tugas: pengaju tidak boleh menyetujui organisasinya sendiri
      if (b.state === 'terverifikasi' && o.created_by === u.id) throw new Fail(403, 'milik_sendiri', 'Organisasi yang kamu ajukan harus disetujui pengelola lain.')
      await q("update orgs set state = $2, review_at = case when $2 = 'terverifikasi' then now() + interval '1 year' else review_at end where id = $1", [id, b.state])
      if (b.state === 'terverifikasi' && !(await q("select 1 from issuer_keys where org_id = $1 and state = 'aktif'", [id])).length) await createKey(q, id, o.slug)
      await queueMail(q, { to: o.email, lang: o.lang, ...SURAT[o.lang].review(o.name, b.state, b.reason, `${config.origin}/#/masuk`) })
      await audit(q, { orgId: id, actorId: u.id, actor: alias('pengelola', u.id), action: { terverifikasi: 'Menyetujui penerbit', ditolak: 'Menolak penerbit', dibekukan: 'Membekukan penerbit' }[b.state], target: o.slug, requestId: c.get('rid') })
    })
    return c.json({ ok: true })
  })
  /** Membantu mengisi TRUST_PROXY dengan benar setelah dipasang: `seen` harus alamat internetmu sendiri. */
  .get('/network', (c) => { platform(c); return c.json({ seen: ip(c), hops: c.req.header('x-forwarded-for')?.split(',').length ?? 0, trusted: config.trustProxy }) })
  /** Keadaan pekerjaan latar, supaya surel yang macet atau log yang tertinggal terlihat tanpa membuka database. */
  .get('/status', async (c) => {
    platform(c)
    const [m] = await db.q('select count(*) filter (where attempts < 12)::int as waiting, count(*) filter (where attempts >= 12)::int as failed, min(next_at) filter (where attempts < 12) as next from mail_queue')
    const [l] = await db.q('select (select coalesce(max(idx) + 1, 0)::int from log_leaves) as leaves, (select coalesce(max(size), 0)::int from log_checkpoints) as signed, (select max(at) from log_checkpoints) as at')
    return c.json({ mail: { ready: config.mailReady, ...m }, log: l })
  })
  .get('/chain', async (c) => { platform(c); return c.json({ chain: await chainInfo(db.q) }) })
  .get('/audit', async (c) => { platform(c); return c.json({ audit: await auditList(db.q, '', []) }) })
