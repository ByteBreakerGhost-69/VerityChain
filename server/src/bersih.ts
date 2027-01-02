import type { Db } from './db.ts'

/** Masa simpan. Data yang sudah tidak berguna dihapus sendiri; rinciannya di docs/security/SECURITY_AUDIT.md. */
const RULES: [string, string][] = [
  ['rate_limits', 'expires_at < now()'],
  ['sessions', 'expires_at < now()'],
  ['email_tokens', 'expires_at < now()'],
  ['invites', "expires_at < now() - interval '30 days'"],
  ['presentations', "least(expires_at, coalesce(withdrawn_at, expires_at)) < now() - interval '90 days'"],
  // Jawabannya berisi klaim yang dibuka pemegang, jadi umurnya pendek
  ['verify_requests', "expires_at < now() - interval '1 hour'"],
  ['wallet_offers', "expires_at < now() - interval '1 hour'"],
  ['mail_queue', "attempts >= 12 and next_at < now() - interval '7 days'"],
  ['users', "email_verified_at is null and created_at < now() - interval '30 days'"],
]
export async function clean(db: Db) {
  const gone: Record<string, number> = {}
  for (const [t, where] of RULES) gone[t] = (await db.q(`delete from ${t} where ${where} returning 1 as x`)).length
  return gone
}
