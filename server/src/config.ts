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
  BREVO_API_KEY: z.string().default(''),
  MAIL_PAUSED: z.string().default(''),
  OID4VCI: z.string().default(''),
  INLINE_JOBS: z.string().default(''),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(12),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  CHAIN_RPC_URL: z.string().default(''),
  CHAIN_ID: z.coerce.number().int().positive().optional().or(z.literal('').transform(() => undefined)),
  CHAIN_CONTRACT: z.string().regex(/^(0x[0-9a-fA-F]{40})?$/).default(''),
  CHAIN_WRITER_KEY: z.string().regex(/^(0x[0-9a-fA-F]{64})?$/, 'harus 0x diikuti 64 digit heksadesimal').default(''),
  CHAIN_NAME: z.string().default(''),
  CHAIN_EXPLORER: z.union([z.literal(''), z.url()]).default(''),
  CHAIN_CONFIRMATIONS: z.coerce.number().int().min(1).default(12),
  CHAIN_INTERVAL_MINUTES: z.coerce.number().min(0).default(60),
  CHAIN_MAX_FEE_GWEI: z.coerce.number().positive().default(50),
})
const env = Env.parse(process.env)
export const PROD = env.NODE_ENV === 'production'
export const TEST = env.NODE_ENV === 'test' || !!process.env.NODE_TEST_CONTEXT
/** Hanya dipakai di pengembangan: database tertanam, kunci, dan surel. */
export const DATA = path.resolve(process.env.DATA_DIR || path.join(root, 'data'))

let { MASTER_KEYS, INDEX_KEY } = env
if (PROD) {
  const missing = [...(['DATABASE_URL', 'MASTER_KEYS', 'INDEX_KEY'] as const).filter((k) => !env[k]), ...(env.SMTP_URL || env.BREVO_API_KEY ? (process.env.MAIL_FROM ? [] : ['MAIL_FROM']) : env.MAIL_PAUSED === '1' ? [] : ['SMTP_URL atau BREVO_API_KEY (atau MAIL_PAUSED=1 untuk menutup pendaftaran)'])]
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
/** Blockchain bersifat opsional, tetapi tidak boleh setengah terisi. */
function chain() {
  const need = { CHAIN_RPC_URL: env.CHAIN_RPC_URL, CHAIN_ID: env.CHAIN_ID, CHAIN_CONTRACT: env.CHAIN_CONTRACT, CHAIN_WRITER_KEY: env.CHAIN_WRITER_KEY, CHAIN_NAME: env.CHAIN_NAME }
  const empty = Object.entries(need).filter(([, v]) => !v).map(([k]) => k)
  if (empty.length === Object.keys(need).length) return null
  if (empty.length) throw new Error(`Pengaturan blockchain belum lengkap: ${empty.join(', ')}`)
  const rpc = env.CHAIN_RPC_URL.split(',').map((u) => u.trim())
  if (PROD && rpc.some((u) => !u.startsWith('https://'))) throw new Error('CHAIN_RPC_URL harus https di produksi')
  return {
    rpc, id: env.CHAIN_ID!, contract: env.CHAIN_CONTRACT.toLowerCase() as `0x${string}`, key: env.CHAIN_WRITER_KEY as `0x${string}`, name: env.CHAIN_NAME, explorer: env.CHAIN_EXPLORER.replace(/\/$/, ''),
    confirmations: env.CHAIN_CONFIRMATIONS, intervalMs: env.CHAIN_INTERVAL_MINUTES * 60_000, maxFeeGwei: env.CHAIN_MAX_FEE_GWEI,
  }
}
const key32 = (s: string, name: string) => { const b = Buffer.from(s, 'base64'); if (b.length !== 32) throw new Error(`${name} harus 32 byte base64`); return b }

export const config = {
  port: env.PORT,
  origin: env.APP_ORIGIN.replace(/\/$/, ''),
  databaseUrl: env.DATABASE_URL,
  // Satu kunci tanpa pengenal diterima, supaya hosting bisa membuatnya sendiri dan tidak ada orang yang perlu melihatnya
  masterKeys: new Map(MASTER_KEYS.split(',').map((raw, n, all) => { const p = all.length === 1 && !raw.includes(':') ? 'utama:' + raw : raw, i = p.indexOf(':'); if (i < 1) throw new Error('MASTER_KEYS harus berformat id:base64'); return [p.slice(0, i), key32(p.slice(i + 1), 'MASTER_KEYS')] as const })),
  indexKey: key32(INDEX_KEY, 'INDEX_KEY'),
  poolMax: env.DB_POOL_MAX,
  smtp: env.SMTP_URL,
  brevo: env.BREVO_API_KEY,
  /** Selesaikan pekerjaan latar di dalam permintaan, untuk hosting yang membekukan server saat sepi. */
  inlineJobs: env.INLINE_JOBS === '1',
  /** Dompet pihak lain boleh menerima kredensial lewat OpenID4VCI. Mati sampai dicoba dengan dompet sungguhan. */
  oid4vci: env.OID4VCI === '1' || (TEST && env.OID4VCI !== '0'),
  /** false hanya di produksi tanpa penyedia surel. Pendaftaran, lupa kata sandi, dan undangan ditutup. */
  mailReady: !PROD || !!env.SMTP_URL || !!env.BREVO_API_KEY,
  mailFrom: env.MAIL_FROM,
  /** Jumlah proxy tepercaya di depan server. 0 berarti header X-Forwarded-For diabaikan. */
  trustProxy: env.TRUST_PROXY,
  chain: chain(),
}
