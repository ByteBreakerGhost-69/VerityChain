import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

const root = path.resolve(import.meta.dirname, '..')
if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'))

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(8787),
  APP_ORIGIN: z.url().default('http://localhost:5173'),
  DATABASE_URL: z.string().default(''),
  MASTER_KEYS: z.string().default(''),
  INDEX_KEY: z.string().default(''),
  SMTP_URL: z.string().default(''),
  MAIL_FROM: z.string().default('VerityChain <noreply@localhost>'),
  TRUST_PROXY: z.string().default(''),
})
const env = Env.parse(process.env)
export const PROD = env.NODE_ENV === 'production'
export const TEST = env.NODE_ENV === 'test' || !!process.env.NODE_TEST_CONTEXT
/** Hanya dipakai di pengembangan: database tertanam, kunci, dan surel. */
export const DATA = path.resolve(process.env.DATA_DIR || path.join(root, 'data'))

let { MASTER_KEYS, INDEX_KEY } = env
if (PROD) {
  const missing = (['DATABASE_URL', 'MASTER_KEYS', 'INDEX_KEY', 'SMTP_URL'] as const).filter((k) => !env[k])
  if (missing.length) throw new Error(`Variabel wajib di produksi belum diisi: ${missing.join(', ')}`)
  if (!env.APP_ORIGIN.startsWith('https://')) throw new Error('APP_ORIGIN harus https di produksi')
} else if (!MASTER_KEYS || !INDEX_KEY) {
  // Pengembangan: buat kunci sekali dan simpan di data/, folder yang tidak ikut git
  const file = path.join(DATA, 'kunci-pengembangan.json')
  if (TEST) [MASTER_KEYS, INDEX_KEY] = ['uji:' + randomBytes(32).toString('base64'), randomBytes(32).toString('base64')]
  else {
    mkdirSync(DATA, { recursive: true })
    if (!existsSync(file)) writeFileSync(file, JSON.stringify({ MASTER_KEYS: 'dev1:' + randomBytes(32).toString('base64'), INDEX_KEY: randomBytes(32).toString('base64') }), { mode: 0o600 })
    ;({ MASTER_KEYS, INDEX_KEY } = JSON.parse(readFileSync(file, 'utf8')))
  }
}
const key32 = (s: string, name: string) => { const b = Buffer.from(s, 'base64'); if (b.length !== 32) throw new Error(`${name} harus 32 byte base64`); return b }

export const config = {
  port: env.PORT,
  origin: env.APP_ORIGIN.replace(/\/$/, ''),
  databaseUrl: env.DATABASE_URL,
  masterKeys: new Map(MASTER_KEYS.split(',').map((p) => { const i = p.indexOf(':'); if (i < 1) throw new Error('MASTER_KEYS harus berformat id:base64'); return [p.slice(0, i), key32(p.slice(i + 1), 'MASTER_KEYS')] as const })),
  indexKey: key32(INDEX_KEY, 'INDEX_KEY'),
  smtp: env.SMTP_URL,
  mailFrom: env.MAIL_FROM,
  trustProxy: env.TRUST_PROXY === '1',
}
