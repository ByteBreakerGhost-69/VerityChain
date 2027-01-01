import { generateKeyPair, exportJWK, importJWK, CompactSign, compactVerify, type JWK } from 'jose'
import { config } from './config.ts'
import { same, seal, unseal } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { checkProof, rootOf, Tree } from './merkle.ts'

export async function newKey() {
  const k = await generateKeyPair('ES256', { extractable: true })
  return { publicJwk: { ...(await exportJWK(k.publicKey)), alg: 'ES256', use: 'sig' } as JWK, privateJwk: await exportJWK(k.privateKey) }
}
const LOCK = 'select pg_advisory_xact_lock(7002)'

export async function appendLeaf(q: Q, hash: Uint8Array): Promise<number> {
  await q(LOCK)
  const [r] = await q<{ idx: number }>('insert into log_leaves (idx, hash) select coalesce(max(idx) + 1, 0), $1 from log_leaves returning idx', [hash])
  return r.idx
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
const leavesOf = async (q: Q, size: number) => (await q<{ hash: Uint8Array }>('select hash from log_leaves where idx < $1 order by idx', [size])).map((l) => l.hash)
export const latest = async (q: Q) => (await q<Checkpoint>('select * from log_checkpoints order by size desc limit 1'))[0] as Checkpoint | undefined

/** Tanda tangani akar baru jika ada sidik yang belum tercakup. Dijalankan berkala. */
export const checkpoint = (db: Db) => db.tx(async (q) => {
  await q(LOCK)
  const [{ n }] = await q<{ n: number }>('select coalesce(max(idx) + 1, 0)::int as n from log_leaves')
  const old = await latest(q)
  if (n === 0 || old?.size === n) return false
  const leaves = await leavesOf(q, n)
  // Log hanya boleh bertambah: akar lama harus tetap sama jika dihitung ulang
  if (old && !same(rootOf(leaves, 0, old.size), old.root)) throw new Error('Log transparansi tidak konsisten dengan checkpoint terakhir')
  const root = rootOf(leaves), k = await logKey(q)
  const statement = await new CompactSign(new TextEncoder().encode(JSON.stringify({ iss: config.origin + '/log', size: n, root: root.toString('base64url'), iat: Math.floor(Date.now() / 1000) })))
    .setProtectedHeader({ alg: 'ES256', typ: 'veritychain-checkpoint', kid: 'log-1' }).sign(await importJWK(JSON.parse(unseal(k.private_enc, 'system:log')), 'ES256'))
  await q('insert into log_checkpoints (size, root, statement) values ($1, $2, $3)', [n, root, statement])
  return true
})

let tree = new Tree()
/** Pohon di memori yang mencakup setidaknya `size` daun; hanya daun baru yang dibaca dari database. */
async function treeFor(q: Q, cp: Checkpoint) {
  if (tree.size < cp.size || !same(tree.root(cp.size), cp.root)) {
    const next = tree.size < cp.size ? tree : new Tree(), have = next.size
    for (const l of await q<{ hash: Uint8Array }>('select hash from log_leaves where idx >= $1 and idx < $2 order by idx', [have, cp.size])) next.add(l.hash)
    tree = next
    if (tree.size < cp.size || !same(tree.root(cp.size), cp.root)) {
      // Mungkin sisa database lain atau pembacaan yang bertabrakan: bangun ulang sekali dari awal
      tree = new Tree(); for (const h of await leavesOf(q, cp.size)) tree.add(h)
      if (tree.size < cp.size || !same(tree.root(cp.size), cp.root)) { tree = new Tree(); return null }
    }
  }
  return tree
}
/** Bukti bahwa daun berisi `hash` termasuk dalam checkpoint terakhir, atau dalam log berukuran `size`. */
export async function inclusion(q: Q, hash: Uint8Array, idx?: number, size?: number) {
  const cp = await latest(q)
  const [leaf] = await q<{ idx: number }>('select idx from log_leaves where hash = $1', [hash])
  if (!leaf || (idx !== undefined && leaf.idx !== idx)) return { state: 'missing' as const }
  if (!cp || leaf.idx >= (size ?? cp.size)) return { state: 'pending' as const }
  const t = await treeFor(q, cp), n = size ?? cp.size
  if (!t || n > cp.size) return { state: 'missing' as const }
  const proof = t.proof(leaf.idx, n), root = t.root(n)
  return checkProof(hash, leaf.idx, n, proof, root) ? { state: 'included' as const, index: leaf.idx, size: n, root, proof, checkpoint: cp } : { state: 'missing' as const }
}
export async function verifyLog(q: Q) {
  const cps = await q<Checkpoint>('select * from log_checkpoints order by size')
  if (!cps.length) return { checkpoints: 0, brokenAt: null }
  const leaves = await leavesOf(q, cps.at(-1)!.size), key = await importJWK((await logKey(q)).public_jwk, 'ES256')
  for (const c of cps) {
    const body = await compactVerify(c.statement, key).then((v) => JSON.parse(new TextDecoder().decode(v.payload)), () => null)
    if (leaves.length < c.size || !same(rootOf(leaves, 0, c.size), c.root) || body?.size !== c.size || body?.root !== Buffer.from(c.root).toString('base64url')) return { checkpoints: cps.length, brokenAt: c.size }
  }
  return { checkpoints: cps.length, brokenAt: null }
}
export const logJwks = async (q: Q) => ({ keys: (await q<{ public_jwk: JWK }>("select public_jwk from system_keys where name = 'log'")).map((k) => k.public_jwk) })
