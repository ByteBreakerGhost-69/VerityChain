import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import nodemailer from 'nodemailer'
import { config, DATA, TEST } from './config.ts'
import { seal, unseal } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { Fail } from './http.ts'
import { wake } from './pekerja.ts'
import { type Change, type Lang, SURAT } from './surat.ts'

/** `lang` hanya menentukan kalimat penutup; isi dan judul sudah jadi dari surat.ts. */
export type Mail = { to: string; subject: string; text: string; lang?: Lang }
/** Surel masuk antrean dalam transaksi yang sama dengan perubahannya, lalu dikirim terpisah dengan percobaan ulang. */
export async function queueMail(q: Q, m: Mail) {
  const id = randomUUID()
  await q('insert into mail_queue (id, content_enc) values ($1, $2)', [id, seal(JSON.stringify(m), 'mail:' + id)])
  wake('surel')
}
/** Kabari pemilik akun tentang perubahan keamanan, supaya pembajakan cepat ketahuan. */
export async function notify(q: Q, userId: string, kind: Change, what = '') {
  if (!config.mailReady) return
  const [u] = await q<{ email: string; lang: Lang }>('select email, lang from users where id = $1', [userId])
  if (u) await queueMail(q, { to: u.email, lang: u.lang, ...SURAT[u.lang].changed(kind, what, `${config.origin}/#/akun`) })
}
/** Tindakan yang tidak ada gunanya tanpa surel ditolak terus terang, bukan berpura-pura terkirim. */
export function needMail() { if (!config.mailReady) throw new Fail(503, 'surel_belum_siap', 'Pendaftaran belum dibuka karena pengiriman surel belum siap. Coba lagi lain waktu.') }
/** Hanya terisi saat pengujian. */
export const testInbox: Mail[] = []
const smtp = config.smtp ? nodemailer.createTransport(config.smtp) : null
/** Lewat HTTPS: hosting gratis seperti Render menutup port SMTP. */
async function brevo(m: Mail, text: string) {
  const [, name, mail] = config.mailFrom.match(/^(.*?)\s*<(.+)>$/) ?? [null, '', config.mailFrom]
  const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', signal: AbortSignal.timeout(15_000), headers: { 'api-key': config.brevo, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { ...(name && { name }), email: mail }, to: [{ email: m.to }], subject: m.subject, textContent: text }) })
  await r.body?.cancel()
  if (!r.ok) throw Object.assign(new Error('Brevo menolak surel'), { code: 'BREVO_' + r.status })
}
async function deliver(m: Mail, id: string) {
  const text = `${m.text}\n\n${SURAT[m.lang ?? 'id'].footer}`
  if (TEST) testInbox.push(m)
  else if (config.brevo) await brevo(m, text)
  else if (smtp) await smtp.sendMail({ from: config.mailFrom, to: m.to, subject: m.subject, text })
  else {
    const dir = path.join(DATA, 'surel'); mkdirSync(dir, { recursive: true })
    const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${id.slice(0, 4)}.txt`)
    writeFileSync(file, `Kepada: ${m.to}\nPerihal: ${m.subject}\n\n${text}\n`)
    console.log(JSON.stringify({ level: 'info', msg: 'surel pengembangan ditulis', file }))
  }
}
/** Mengembalikan true jika masih ada surel di antrean, supaya percobaan ulang tidak menunggu lama. */
export async function sendQueued(db: Db) {
  // Tanpa penyedia, surel menunggu tersegel di antrean. Jangan habiskan jatah percobaannya
  if (!config.mailReady) return false
  for (;;) {
    const more = await db.tx(async (q) => {
      const [m] = await q<{ id: string; content_enc: Uint8Array; attempts: number }>('select id, content_enc, attempts from mail_queue where next_at <= now() and attempts < 12 order by next_at limit 1 for update skip locked')
      if (!m) return false
      try { await deliver(JSON.parse(unseal(m.content_enc, 'mail:' + m.id)), m.id); await q('delete from mail_queue where id = $1', [m.id]) }
      catch (e) { await q("update mail_queue set attempts = attempts + 1, last_error = $2, next_at = now() + make_interval(secs => least(21600, 30 * power(2, attempts))) where id = $1", [m.id, String((e as { code?: string }).code ?? 'gagal')]) }
      return true
    })
    if (!more) return (await db.q("select 1 from mail_queue where attempts < 12 and next_at < now() + interval '10 minutes' limit 1")).length > 0
  }
}
