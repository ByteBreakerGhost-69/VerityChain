/**
 * Cadangan PostgreSQL terenkripsi (AES-256-GCM). Butuh pg_dump dan pg_restore dengan versi minimal sama dengan server.
 *   BACKUP_KEY=<32 byte base64> DATABASE_URL=... node ops/cadangan.ts buat cadangan.vcb
 *   BACKUP_KEY=... PULIH_URL=postgres://.../database_kosong node ops/cadangan.ts pulihkan cadangan.vcb
 * MASTER_KEYS dan INDEX_KEY TIDAK ikut dicadangkan. Simpan terpisah: tanpa keduanya, isi cadangan tidak bisa dibaca.
 */
import { spawn } from 'node:child_process'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { closeSync, createReadStream, createWriteStream, existsSync, openSync, readSync, renameSync, rmSync, statSync } from 'node:fs'
import { finished, pipeline } from 'node:stream/promises'
import pg from 'pg'

const MAGIC = Buffer.from('VCB1'), HEAD = MAGIC.length + 12, TAG = 16
const need = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`Isi ${k} dulu`); return v }
const key = () => { const b = Buffer.from(need('BACKUP_KEY'), 'base64'); if (b.length !== 32) throw new Error('BACKUP_KEY harus 32 byte base64'); return b }
/** Alamat database lewat variabel lingkungan, bukan argumen, supaya sandinya tidak terlihat di daftar proses. */
const env = (url: string) => { const u = new URL(url); return { ...process.env, PGHOST: u.hostname, PGPORT: u.port || '5432', PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password), PGDATABASE: u.pathname.slice(1), ...(u.searchParams.get('sslmode') && { PGSSLMODE: u.searchParams.get('sslmode')! }) } }
const exit = (p: ReturnType<typeof spawn>, name: string) => new Promise<void>((ok, no) => { p.once('error', no); p.once('close', (c) => (c === 0 ? ok() : no(new Error(`${name} gagal (${c})`)))) })

async function create(file: string) {
  if (existsSync(file)) throw new Error('Berkas itu sudah ada. Cadangan lama tidak ditimpa')
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv); c.setAAD(MAGIC)
  const dump = spawn('pg_dump', ['--format=custom', '--no-owner', '--no-privileges'], { env: env(need('DATABASE_URL')), stdio: ['ignore', 'pipe', 'inherit'] }), out = createWriteStream(file + '.baru', { mode: 0o600 })
  try {
    out.write(Buffer.concat([MAGIC, iv]))
    await Promise.all([pipeline(dump.stdout!, c, out, { end: false }), exit(dump, 'pg_dump')])
    out.end(c.getAuthTag()); await finished(out); renameSync(file + '.baru', file)
  } catch (e) { out.destroy(); rmSync(file + '.baru', { force: true }); throw e }
  console.log(`Cadangan selesai: ${file} (${statSync(file).size} byte)`)
}
async function restore(file: string) {
  const url = need('PULIH_URL'), size = statSync(file).size, fd = openSync(file, 'r'), head = Buffer.alloc(HEAD), tag = Buffer.alloc(TAG), plain = file + '.terbuka'
  try { readSync(fd, head, 0, HEAD, 0); readSync(fd, tag, 0, TAG, size - TAG) } finally { closeSync(fd) }
  if (!head.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Bukan berkas cadangan VerityChain')
  const db = new pg.Client({ connectionString: url }); await db.connect()
  try { if (Number((await db.query("select count(*) as n from information_schema.tables where table_schema = 'public'")).rows[0].n)) throw new Error('Database tujuan tidak kosong. Pemulihan tidak pernah menimpa data') } finally { await db.end() }
  const d = createDecipheriv('aes-256-gcm', key(), head.subarray(MAGIC.length)); d.setAAD(MAGIC); d.setAuthTag(tag)
  try {
    // Dibuka utuh dulu: tanda keaslian baru terbukti setelah byte terakhir, jadi tidak ada yang dipulihkan sebelum itu
    await pipeline(createReadStream(file, { start: HEAD, end: size - TAG - 1 }), d, createWriteStream(plain, { mode: 0o600 })).catch(() => { throw new Error('Cadangan rusak, diubah, atau BACKUP_KEY salah') })
    const e = env(url); await exit(spawn('pg_restore', ['--no-owner', '--no-privileges', '--exit-on-error', '--single-transaction', '--dbname', e.PGDATABASE!, plain], { env: e, stdio: ['ignore', 'inherit', 'inherit'] }), 'pg_restore')
  } finally { rmSync(plain, { force: true }) }
  console.log('Pemulihan selesai. Periksa dengan: DATABASE_URL=<database baru> npm run admin -- audit:verify')
}
const [cmd, file] = process.argv.slice(2)
try {
  if (cmd === 'buat' && file) await create(file); else if (cmd === 'pulihkan' && file) await restore(file)
  else if (cmd === 'kunci') console.log('BACKUP_KEY=' + randomBytes(32).toString('base64'))
  else throw new Error('Pakai: node ops/cadangan.ts kunci | buat <berkas> | pulihkan <berkas>')
} catch (e) { console.error((e as Error).message); process.exitCode = 1 }
