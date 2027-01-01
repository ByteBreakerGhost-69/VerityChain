/** Ukur biaya checkpoint dan bukti saat log membesar: npm run bench. Cara lama ikut dihitung sebagai pembanding. */
import { appendLeaf, checkpoint, inclusion } from '../src/log.ts'
import { sha256 } from '../src/crypto.ts'
import { openDb } from '../src/db.ts'
import { rootOf, Tree } from '../src/merkle.ts'

const ms = async (f: () => Promise<unknown>) => { const t = performance.now(); await f(); return performance.now() - t }, mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1].toFixed(1)
const sizes = (process.argv[2] ?? '1000,10000,100000').split(',').map(Number), rows = []
for (const size of sizes) {
  const db = await openDb('memory'), tree = new Tree(), hash = (i: number) => sha256('bench' + i)
  for (let i = 0; i < size; i++) tree.add(hash(i))
  for (let i = 0; i < size; i += 2000) { const p = Array.from({ length: Math.min(2000, size - i) }, (_, k) => i + k); await db.q(`insert into log_leaves (idx, hash) select * from unnest($1::int[], $2::bytea[])`, [p, p.map(hash)]) }
  for (let k = 0; size >> k; k++) for (let i = 0; i < size >> k; i += 2000) { const p = Array.from({ length: Math.min(2000, (size >> k) - i) }, (_, j) => i + j); await db.q('insert into log_nodes (level, idx, hash) select $1, * from unnest($2::int[], $3::bytea[])', [k, p, p.map((j) => tree.at(k, j))]) }
  await checkpoint(db)
  const add: number[] = [], cp: number[] = [], pf: number[] = [], old: number[] = []
  for (let i = 0; i < 9; i++) { add.push(await ms(() => db.tx((q) => appendLeaf(q, hash(size + i))))); cp.push(await ms(() => checkpoint(db))); const at = (i * 7919) % size; pf.push(await ms(() => inclusion(db.q, hash(at), at))) }
  for (let i = 0; i < 3; i++) old.push(await ms(async () => { const l = (await db.q<{ hash: Uint8Array }>('select hash from log_leaves order by idx')).map((x) => x.hash); rootOf(l); rootOf(l, 0, size) }))
  rows.push({ daun: size, 'tambah (ms)': mid(add), 'checkpoint (ms)': mid(cp), 'bukti (ms)': mid(pf), 'checkpoint cara lama (ms)': mid(old) })
  await db.close()
}
console.table(rows)
