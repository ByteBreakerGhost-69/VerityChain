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
  } else if (cmd === 'user:disable' || cmd === 'user:enable') {
    const off = cmd === 'user:disable', mail = (arg ?? '').trim().toLowerCase()
    const done = await db.tx(async (q) => {
      const [u] = await q<{ id: string }>(`update users set disabled_at = ${off ? 'now()' : 'null'} where email = $1 returning id`, [mail])
      if (u) { await q('delete from sessions where user_id = $1', [u.id]); await audit(q, { actorId: u.id, actor: 'Operator server', action: off ? 'Menonaktifkan akun' : 'Mengaktifkan akun', target: u.id, requestId: 'cli' }) }
      return !!u
    })
    console.log(done ? 'Berhasil.' : 'Akun tidak ditemukan.')
    if (!done) process.exitCode = 1
  } else if (cmd === 'mfa:reset') {
    const mail = (arg ?? '').trim().toLowerCase()
    const done = await db.tx(async (q) => {
      const [u] = await q<{ id: string }>('update users set totp_enc = null, totp_at = null where email = $1 and totp_at is not null returning id', [mail])
      if (u) { await q('delete from recovery_codes where user_id = $1', [u.id]); await q('delete from sessions where user_id = $1', [u.id]); await audit(q, { actorId: u.id, actor: 'Operator server', action: 'Mematikan verifikasi dua langkah', target: u.id, requestId: 'cli' }) }
      return !!u
    })
    console.log(done ? 'Berhasil. Pastikan kamu sudah memeriksa identitas pemilik akunnya.' : 'Akun dengan verifikasi dua langkah itu tidak ditemukan.')
    if (!done) process.exitCode = 1
  } else if (cmd === 'keys:rewrap') {
    const { rewrapAll } = await import('./kunci.ts')
    for (const [t, n] of Object.entries(await rewrapAll(db))) console.log(`${t}: ${n} disegel ulang`)
    console.log('Selesai. Kunci induk lama boleh dihapus dari MASTER_KEYS setelah cadangan lama tidak diperlukan lagi.')
  } else if (cmd === 'audit:verify') {
    const a = await verifyAudit(db.q), l = await verifyLog(db.q)
    console.log(a.brokenAt ? `RUSAK: jejak audit tidak cocok mulai nomor ${a.brokenAt}` : `Jejak audit utuh: ${a.count} catatan`)
    console.log(l.brokenAt ? `RUSAK: log transparansi tidak cocok pada ukuran ${l.brokenAt}` : `Log transparansi utuh: ${l.checkpoints} checkpoint`)
    const { verifyChain } = await import('./chain.ts'), c = await verifyChain(db.q)
    if (c) console.log(c.brokenAt ? `RUSAK: catatan blockchain tidak cocok pada ukuran ${c.brokenAt}` : `Catatan blockchain cocok: ${c.count} akar`)
    if (a.brokenAt || l.brokenAt || c?.brokenAt) process.exitCode = 2
  } else {
    console.log('Perintah:\n  keys:generate               buat kunci induk baru\n  platform:grant <surel>      jadikan pengelola platform\n  platform:revoke <surel>     cabut akses pengelola\n  user:disable <surel>        nonaktifkan akun dan keluarkan semua perangkatnya\n  user:enable <surel>         aktifkan lagi akun\n  mfa:reset <surel>           matikan verifikasi dua langkah orang yang kehilangan HP dan kode pemulihannya\n  keys:rewrap                 segel ulang semua data dengan kunci induk pertama\n  audit:verify                periksa keutuhan audit, log, dan catatan blockchain')
    process.exitCode = 1
  }
} finally { await db.close() }
