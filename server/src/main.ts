import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { anchorTick } from './chain.ts'
import { config } from './config.ts'
import { openDb } from './db.ts'
import { clean } from './bersih.ts'
import { checkpoint } from './log.ts'
import { sendQueued } from './mail.ts'
import { problems } from './situs.ts'

const db = await openDb()
const server = serve({ fetch: createApp(db).fetch, port: config.port }, (i) => console.log(JSON.stringify({ level: 'info', msg: 'server siap', port: i.port, db: config.databaseUrl ? 'postgres' : 'tertanam' })))
// Batas waktu supaya koneksi yang sengaja lambat tidak menahan server
if ('requestTimeout' in server) { server.requestTimeout = 30_000; server.headersTimeout = 15_000 }
for (const p of problems) console.error(JSON.stringify({ level: 'error', msg: 'kanal kontak atau dukungan dimatikan', alasan: p }))

let stop = false
/** Pekerjaan berkala. Aman dijalankan di beberapa server sekaligus karena memakai kunci database. */
async function worker(name: string, secs: number, job: () => Promise<unknown>) {
  while (!stop) {
    try { await job() } catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'pekerjaan gagal', name, error: (e as Error).message })) }
    await new Promise((r) => setTimeout(r, secs * 1000).unref())
  }
}
void worker('surel', 3, () => sendQueued(db))
void worker('checkpoint', 15, () => checkpoint(db))
if (config.chain) void worker('rantai', 15, () => anchorTick(db))
void worker('bersih', 3600, () => clean(db))

for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, () => { stop = true; server.close(() => void db.close().then(() => process.exit(0))); setTimeout(() => process.exit(1), 10_000).unref() })
