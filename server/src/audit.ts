import { randomUUID } from 'node:crypto'
import type { Q } from './db.ts'
import { same, sha256 } from './crypto.ts'

type Entry = { orgId?: string | null; actorId?: string | null; actor: string; action: string; target: string; ok?: boolean; requestId: string }
type Row = { seq: number; id: string; at: Date; org_id: string | null; actor_id: string | null; actor: string; action: string; target: string; ok: boolean; request_id: string; prev_hash: Uint8Array; hash: Uint8Array }
const hashRow = (prev: Uint8Array, r: Omit<Row, 'hash' | 'prev_hash'>) => sha256(prev, JSON.stringify([r.seq, r.id, new Date(r.at).toISOString(), r.org_id, r.actor_id, r.actor, r.action, r.target, r.ok, r.request_id]))

/** Tambahkan catatan. Panggil di akhir transaksi: kuncinya ditahan sampai commit. */
export async function audit(q: Q, e: Entry) {
  await q('select pg_advisory_xact_lock(7003)')
  const [last] = await q<{ seq: number; hash: Uint8Array }>('select seq, hash from audit order by seq desc limit 1')
  const row = { seq: (last?.seq ?? 0) + 1, id: randomUUID(), at: new Date(), org_id: e.orgId ?? null, actor_id: e.actorId ?? null, actor: e.actor, action: e.action, target: e.target, ok: e.ok ?? true, request_id: e.requestId }
  const prev = last?.hash ?? sha256('veritychain-audit')
  await q('insert into audit (seq, id, at, org_id, actor_id, actor, action, target, ok, request_id, prev_hash, hash) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
    [row.seq, row.id, row.at, row.org_id, row.actor_id, row.actor, row.action, row.target, row.ok, row.request_id, prev, hashRow(prev, row)])
}
/** Nomor urut pertama yang rusak, atau null jika rantainya utuh. */
export async function verifyAudit(q: Q): Promise<{ count: number; brokenAt: number | null }> {
  let prev: Uint8Array = sha256('veritychain-audit'), seq = 0
  for (;;) {
    const rows = await q<Row>('select * from audit where seq > $1 order by seq limit 1000', [seq])
    if (!rows.length) return { count: seq, brokenAt: null }
    for (const r of rows) {
      if (r.seq !== seq + 1 || !same(r.prev_hash, prev) || !same(r.hash, hashRow(prev, r))) return { count: seq, brokenAt: seq + 1 }
      prev = r.hash; seq = r.seq
    }
  }
}
