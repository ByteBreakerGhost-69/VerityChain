import { rewrap } from './crypto.ts'
import type { Db } from './db.ts'

/** Semua kolom tersegel beserta konteks (aad) yang mengikatnya ke barisnya. */
const SEALED: [table: string, id: string, column: string, aad: string][] = [
  ['issuer_keys', 'kid', 'private_enc', 'issuer-key:'], ['system_keys', 'name', 'private_enc', 'system:'], ['credentials', 'id', 'subject_enc', 'subject:'], ['credentials', 'id', 'payload_enc', 'payload:'],
  ['users', 'id', 'totp_enc', 'totp:'], ['presentations', 'id', 'code_enc', 'proof:'], ['verify_requests', 'id', 'result_enc', 'request:'], ['mail_queue', 'id', 'content_enc', 'mail:'],
]
/** Dipakai saat memutar kunci induk. Per baris, jadi aman diulang jika terhenti di tengah. */
export async function rewrapAll(db: Db) {
  const done: Record<string, number> = {}
  for (const [table, id, column, aad] of SEALED) {
    let n = 0
    for (const { k } of await db.q<{ k: string }>(`select ${id}::text as k from ${table} where ${column} is not null`)) n += await db.tx(async (q) => {
      const [r] = await q<{ v: Uint8Array | null }>(`select ${column} as v from ${table} where ${id}::text = $1 for update`, [k])
      const next = r?.v && rewrap(r.v, aad + k)
      if (!next) return 0
      await q(`update ${table} set ${column} = $2 where ${id}::text = $1`, [k, next])
      return 1
    })
    done[`${table}.${column}`] = n
  }
  return done
}
