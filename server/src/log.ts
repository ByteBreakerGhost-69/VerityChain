import { generateKeyPair, exportJWK, importJWK, CompactSign, compactVerify, type JWK } from 'jose'
import { config } from './config.ts'
import { same, seal, unseal } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { wake } from './pekerja.ts'
import { checkProof, cover, fold, grow, path, siblings, type Spot, Tree } from './merkle.ts'

export async function newKey() {
  const k = await generateKeyPair('ES256', { extractable: true })
  return { publicJwk: { ...(await exportJWK(k.publicKey)), alg: 'ES256', use: 'sig' } as JWK, privateJwk: await exportJWK(k.privateKey) }
}
const LOCK = 'select pg_advisory_xact_lock(7002)'

export async function appendLeaf(q: Q, hash: Uint8Array): Promise<number> {
  await q(LOCK)
  const [r] = await q<{ idx: number }>('insert into log_leaves (idx, hash) select coalesce(max(idx) + 1, 0), $1 from log_leaves returning idx', [hash])
  const have = await nodes(q, siblings(r.idx)), fresh = grow(r.idx, hash, have)
  for (const n of fresh) await q('insert into log_nodes (level, idx, hash) values ($1, $2, $3)', [n.level, n.idx, n.hash])
  wake('checkpoint')
  return r.idx
}
/** Ambil beberapa simpul sekaligus. Simpul yang hilang berarti log rusak, jadi dianggap galat, bukan dilewati. */
async function nodes(q: Q, want: Spot[]) {
  const m = new Map<string, Uint8Array>()
  if (want.length) for (const n of await q<{ level: number; idx: number; hash: Uint8Array }>('select n.level, n.idx, n.hash from log_nodes n join unnest($1::int[], $2::int[]) w (level, idx) on n.level = w.level and n.idx = w.idx', [want.map((w) => w[0]), want.map((w) => w[1])])) m.set(n.level + ':' + n.idx, n.hash)
  return (level: number, idx: number) => { const h = m.get(level + ':' + idx); if (!h) throw new Error(`Simpul log ${level}:${idx} hilang`); return h }
}
async function logKey(q: Q) {
  let [k] = await q<{ public_jwk: JWK; private_enc: Uint8Array }>("select public_jwk, private_enc from system_keys where name = 'log'")
  if (!k) {
    const n = await newKey()
    await q("insert into system_keys (name, public_jwk, private_enc) values ('log', $1::jsonb, $2)", [JSON.stringify({ ...n.publicJwk, kid: 'log-1' }), seal(JSON.stringify(n.privateJwk), 'system:log')])
    ;[k] = await q("select public_jwk, private_enc from system_keys where name = 'log'")
  }
  return k
}
export type Checkpoint = { size: number; root: Uint8Array; statement: string; at: Date; chain_ref: string | null }
export const latest = async (q: Q) => (await q<Checkpoint>('select * from log_checkpoints order by size desc limit 1'))[0] as Checkpoint | undefined

/** Tanda tangani akar baru jika ada sidik yang belum tercakup. Dijalankan berkala. */
export const checkpoint = (db: Db) => db.tx(async (q) => {
  await q(LOCK)
  const [{ n }] = await q<{ n: number }>('select coalesce(max(idx) + 1, 0)::int as n from log_leaves')
  const old = await latest(q)
  if (n === 0 || old?.size === n) return false
  const get = await nodes(q, [...cover(0, n), ...(old ? cover(0, old.size) : [])])
  // Log hanya boleh bertambah: akar lama harus tetap sama jika dihitung ulang
  if (old && !same(fold(get, 0, old.size), old.root)) throw new Error('Log transparansi tidak konsisten dengan checkpoint terakhir')
  const root = fold(get, 0, n), k = await logKey(q)
  const statement = await new CompactSign(new TextEncoder().encode(JSON.stringify({ iss: config.origin + '/log', size: n, root: Buffer.from(root).toString('base64url'), iat: Math.floor(Date.now() / 1000) })))
    .setProtectedHeader({ alg: 'ES256', typ: 'veritychain-checkpoint', kid: 'log-1' }).sign(await importJWK(JSON.parse(unseal(k.private_enc, 'system:log')), 'ES256'))
  await q('insert into log_checkpoints (size, root, statement) values ($1, $2, $3)', [n, root, statement])
  return true
})

/** Bukti bahwa daun berisi `hash` termasuk dalam checkpoint terakhir, atau dalam log berukuran `size`. */
export async function inclusion(q: Q, hash: Uint8Array, idx?: number, size?: number) {
  const cp = await latest(q)
  const [leaf] = await q<{ idx: number }>('select idx from log_leaves where hash = $1', [hash])
  if (!leaf || (idx !== undefined && leaf.idx !== idx)) return { state: 'missing' as const }
  if (!cp || leaf.idx >= (size ?? cp.size)) return { state: 'pending' as const }
  const n = size ?? cp.size
  if (n > cp.size) return { state: 'missing' as const }
  const steps = path(leaf.idx, n), get = await nodes(q, [...cover(0, cp.size), ...cover(0, n), ...steps.flatMap(([a, b]) => cover(a, b))])
  let proof: Uint8Array[], root: Uint8Array
  try {
    if (!same(fold(get, 0, cp.size), cp.root)) return { state: 'missing' as const }
    proof = steps.map(([a, b]) => fold(get, a, b)); root = fold(get, 0, n)
  } catch { return { state: 'missing' as const } }
  return checkProof(hash, leaf.idx, n, proof, root) ? { state: 'included' as const, index: leaf.idx, size: n, root, proof, checkpoint: cp } : { state: 'missing' as const }
}
/** Pemeriksaan menyeluruh dari daun mentah; tidak mempercayai simpul yang tersimpan. */
export async function verifyLog(q: Q) {
  const cps = await q<Checkpoint>('select * from log_checkpoints order by size')
  if (!cps.length) return { checkpoints: 0, brokenAt: null }
  const tree = new Tree(), end = cps.at(-1)!.size
  for (let from = 0; from < end;) {
    const part = await q<{ hash: Uint8Array }>('select hash from log_leaves where idx >= $1 and idx < $2 order by idx limit 5000', [from, end])
    if (!part.length) break
    for (const l of part) tree.add(l.hash)
    from += part.length
  }
  const key = await importJWK((await logKey(q)).public_jwk, 'ES256')
  for (const c of cps) {
    const body = await compactVerify(c.statement, key).then((v) => JSON.parse(new TextDecoder().decode(v.payload)), () => null)
    if (tree.size < c.size || !same(tree.root(c.size), c.root) || body?.size !== c.size || body?.root !== Buffer.from(c.root).toString('base64url')) return { checkpoints: cps.length, brokenAt: c.size }
  }
  // Setiap simpul tersimpan harus ada dan sama dengan hasil hitung ulang
  for (let level = 0; end >> level; level++) for (let from = 0; from < end >> level; from += 5000) {
    const to = Math.min(end >> level, from + 5000), part = await q<{ idx: number; hash: Uint8Array }>('select idx, hash from log_nodes where level = $1 and idx >= $2 and idx < $3 order by idx', [level, from, to])
    if (part.length !== to - from || part.some((n, i) => n.idx !== from + i || !same(n.hash, tree.at(level, n.idx)))) return { checkpoints: cps.length, brokenAt: end }
  }
  return { checkpoints: cps.length, brokenAt: null }
}
export const logJwks = async (q: Q) => ({ keys: (await q<{ public_jwk: JWK }>("select public_jwk from system_keys where name = 'log'")).map((k) => k.public_jwk) })
