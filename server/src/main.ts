import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { anchorTick } from './chain.ts'
import { config } from './config.ts'
import { openDb } from './db.ts'
import { clean } from './bersih.ts'
import { checkpoint } from './log.ts'
import { sendQueued } from './mail.ts'
import { inlineJobs, stopWorkers, worker } from './pekerja.ts'
import { problems } from './situs.ts'

const db = await openDb()
const settle = config.inlineJobs ? inlineJobs({
  surel: { every: 600_000, run: () => sendQueued(db) }, checkpoint: { every: 600_000, run: () => checkpoint(db) }, bersih: { every: 3600_000, run: () => clean(db) },
  ...(config.chain && { rantai: { every: 15_000, run: () => anchorTick(db) } }),
}) : undefined
const server = serve({ fetch: createApp(db, settle).fetch, port: config.port }, (i) => console.log(JSON.stringify({ level: 'info', msg: 'server siap', port: i.port, db: config.databaseUrl ? 'postgres' : 'tertanam' })))
// Batas waktu supaya koneksi yang sengaja lambat tidak menahan server
if ('requestTimeout' in server) { server.requestTimeout = 30_000; server.headersTimeout = 15_000 }
if (!config.mailReady) console.error(JSON.stringify({ level: 'error', msg: 'surel belum diatur: pendaftaran, lupa kata sandi, dan undangan ditutup' }))
for (const p of problems) console.error(JSON.stringify({ level: 'error', msg: 'kanal kontak atau dukungan dimatikan', alasan: p }))

// Aman dijalankan di beberapa server sekaligus karena memakai kunci database. Surel yang gagal dicoba lagi paling lambat 10 menit setelah waktunya
if (!config.inlineJobs) {
  void worker('surel', 3, 600, () => sendQueued(db))
  void worker('checkpoint', 15, 600, () => checkpoint(db))
  if (config.chain) void worker('rantai', 15, 15, () => anchorTick(db))
  void worker('bersih', 3600, 3600, () => clean(db))
}

for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, () => { stopWorkers(); server.close(() => void db.close().then(() => process.exit(0))); setTimeout(() => process.exit(1), 10_000).unref() })
