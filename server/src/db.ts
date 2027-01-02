import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { config, DATA } from './config.ts'

/** Antarmuka tipis supaya PostgreSQL server dan PostgreSQL tertanam memakai SQL yang sama. */
export type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>
export type Db = { q: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T>; exec: (sql: string) => Promise<unknown>; close: () => Promise<void> }

export async function openDb(mode: 'auto' | 'memory' = 'auto'): Promise<Db> {
  const db = config.databaseUrl && mode === 'auto' ? server() : await embedded(mode === 'memory' ? undefined : path.join(DATA, 'pg'))
  await migrate(db)
  return db
}

function server(): Db {
  const pool = new pg.Pool({ connectionString: config.databaseUrl, max: config.poolMax, connectionTimeoutMillis: 15_000, statement_timeout: 15_000, idle_in_transaction_session_timeout: 20_000 })
  pool.on('error', (e) => console.error(JSON.stringify({ level: 'error', msg: 'koneksi database', error: e.message })))
  const used = new WeakMap<pg.PoolClient, number>()
  /**
   * Koneksi yang lama diam mungkin sudah diputus: database gratis tertidur, atau server ini dibekukan hosting.
   * Diperiksa sebelum dipakai, jadi perintah yang mengubah data tidak pernah perlu diulang.
   */
  const lease = async () => {
    for (;;) {
      const c = await pool.connect(), at = used.get(c)
      if (at === undefined || Date.now() - at < 5_000) return c
      try { await Promise.race([c.query('select 1'), new Promise((_, no) => setTimeout(() => no(new Error('koneksi mati')), 3_000).unref())]); return c } catch (e) { c.release(e as Error) }
    }
  }
  const give = (c: pg.PoolClient, broken?: Error) => { used.set(c, Date.now()); c.release(broken) }
  const once = async (sql: string, params?: unknown[]) => { const c = await lease(); let broken: Error | undefined; try { return await c.query(sql, params) } catch (e) { if (!(e as { code?: string }).code) broken = e as Error; throw e } finally { give(c, broken) } }
  return {
    q: async (sql, params) => (await once(sql, params)).rows as never,
    exec: (sql) => once(sql),
    tx: async (fn) => {
      const c = await lease()
      let broken: Error | undefined
      try {
        await c.query('begin')
        const out = await fn(async (sql, params) => (await c.query(sql, params)).rows)
        await c.query('commit')
        return out
      } catch (e) {
        await c.query('rollback').catch((r: Error) => { broken = r })
        throw e
      } finally { give(c, broken) }
    },
    close: () => pool.end(),
  }
}
async function embedded(dir?: string): Promise<Db> {
  if (dir) { mkdirSync(path.dirname(dir), { recursive: true }); await lock(dir) }
  const lite = await PGlite.create(dir)
  return {
    q: async <T,>(sql: string, params?: unknown[]) => (await lite.query<T>(sql, params)).rows,
    exec: (sql) => lite.exec(sql),
    tx: (fn) => lite.transaction((t) => fn(async <T,>(sql: string, params?: unknown[]) => (await t.query<T>(sql, params)).rows)) as never,
    close: () => lite.close(),
  }
}

/**
 * Database tertanam hanya boleh dibuka satu proses; dua sekaligus bisa merusaknya.
 * Kuncinya soket lokal, bukan berkas PID: sistem operasi melepasnya sendiri saat proses mati, walau dimatikan paksa.
 */
async function lock(dir: string) {
  const win = process.platform === 'win32', addr = win ? '\\\\.\\pipe\\veritychain-' + createHash('sha256').update(path.resolve(dir).toLowerCase()).digest('hex').slice(0, 24) : dir + '.sock'
  const hold = () => new Promise<boolean>((ok, no) => { const s = net.createServer((c) => c.destroy()); s.once('error', (e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' ? ok(false) : no(e))); s.listen(addr, () => { s.unref(); ok(true) }) })
  if (await hold()) return
  // Di Linux dan macOS berkas soket bisa tertinggal; hanya dihapus jika tidak ada yang menjawab
  const alive = win || await new Promise<boolean>((ok) => { const c = net.connect(addr); c.once('connect', () => { c.destroy(); ok(true) }); c.once('error', () => ok(false)) })
  if (!alive) { rmSync(addr, { force: true }); if (await hold()) return }
  throw new Error('Database pengembangan sedang dipakai. Hentikan server dulu, lalu coba lagi.')
}

async function migrate(db: Db) {
  // Hosting bisa menyalakan beberapa server sekaligus. `if not exists` saja tidak aman saat bersamaan, jadi ikut memakai kunci
  await db.tx(async (q) => {
    await q('select pg_advisory_xact_lock(7001)')
    await q('create table if not exists migrations (name text primary key, checksum text not null, at timestamptz not null default now())')
  })
  const dir = path.resolve(import.meta.dirname, '../migrations')
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(path.join(dir, name), 'utf8').replaceAll('\r\n', '\n'), sum = createHash('sha256').update(sql).digest('hex')
    await db.tx(async (q) => {
      await q('select pg_advisory_xact_lock(7001)')
      const [old] = await q<{ checksum: string }>('select checksum from migrations where name = $1', [name])
      if (old) { if (old.checksum !== sum) throw new Error(`Migrasi ${name} berubah setelah dipakai`); return }
      // Pernyataan dijalankan satu per satu; isi fungsi $$...$$ tidak dipecah
      for (const s of split(sql)) await q(s)
      await q('insert into migrations (name, checksum) values ($1, $2)', [name, sum])
    })
  }
}
export function split(sql: string) {
  const out: string[] = []
  let cur = '', body = false
  for (const line of sql.split('\n')) {
    if (line.trimStart().startsWith('--') && !body) continue
    cur += line + '\n'
    if ((line.match(/\$\$/g)?.length ?? 0) % 2) body = !body
    if (!body && line.trimEnd().endsWith(';')) { out.push(cur.trim().replace(/;$/, '')); cur = '' }
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}
