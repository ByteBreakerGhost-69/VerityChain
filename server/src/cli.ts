import { randomBytes } from 'node:crypto'

const [cmd, arg] = process.argv.slice(2)
if (cmd === 'keys:generate') {
  console.log(`MASTER_KEYS=k${new Date().getFullYear()}:${randomBytes(32).toString('base64')}\nINDEX_KEY=${randomBytes(32).toString('base64')}`)
  process.exit(0)
}
const { openDb } = await import('./db.ts'), { verifyAudit, audit } = await import('./audit.ts'), { verifyLog } = await import('./log.ts')
const db = await openDb()
try {
  if (cmd === 'platform:grant' || cmd === 'platform:revoke') {
    const on = cmd === 'platform:grant', mail = (arg ?? '').trim().toLowerCase()
    const done = await db.tx(async (q) => {
      const [u] = await q<{ id: string }>('update users set platform_admin = $2 where email = $1 and email_verified_at is not null returning id', [mail, on])
      if (u) await audit(q, { actorId: u.id, actor: 'Operator server', action: on ? 'Memberi akses pengelola' : 'Mencabut akses pengelola', target: u.id, requestId: 'cli' })
      return !!u
    })
    console.log(done ? 'Berhasil.' : 'Akun dengan surel terkonfirmasi itu tidak ditemukan.')
    if (!done) process.exitCode = 1
  } else if (cmd === 'audit:verify') {
    const a = await verifyAudit(db.q), l = await verifyLog(db.q)
    console.log(a.brokenAt ? `RUSAK: jejak audit tidak cocok mulai nomor ${a.brokenAt}` : `Jejak audit utuh: ${a.count} catatan`)
    console.log(l.brokenAt ? `RUSAK: log transparansi tidak cocok pada ukuran ${l.brokenAt}` : `Log transparansi utuh: ${l.checkpoints} checkpoint`)
    const { verifyChain } = await import('./chain.ts'), c = await verifyChain(db.q)
    if (c) console.log(c.brokenAt ? `RUSAK: catatan blockchain tidak cocok pada ukuran ${c.brokenAt}` : `Catatan blockchain cocok: ${c.count} akar`)
    if (a.brokenAt || l.brokenAt || c?.brokenAt) process.exitCode = 2
  } else {
    console.log('Perintah:\n  keys:generate               buat kunci induk baru\n  platform:grant <surel>      jadikan pengelola platform\n  platform:revoke <surel>     cabut akses pengelola\n  audit:verify                periksa keutuhan audit, log, dan catatan blockchain')
    process.exitCode = 1
  }
} finally { await db.close() }
