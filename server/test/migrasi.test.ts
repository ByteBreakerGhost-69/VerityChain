import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { sha256 } from '../src/crypto.ts'
import { split } from '../src/db.ts'
import { Tree } from '../src/merkle.ts'

const DIR = path.resolve(import.meta.dirname, '../migrations'), files = readdirSync(DIR).sort(), read = (f: string) => split(readFileSync(path.join(DIR, f), 'utf8').replaceAll('\r\n', '\n'))
test('naik versi: log lama yang sudah berisi mendapat simpul yang benar', async () => {
  for (const n of [0, 1, 2, 13, 64]) {
    const db = await PGlite.create(), tree = new Tree(); for (const f of files.filter((f) => f < '004')) for (const s of read(f)) await db.query(s)
    for (let i = 0; i < n; i++) { const h = sha256('lama' + i); tree.add(h); await db.query('insert into log_leaves (idx, hash) values ($1, $2)', [i, h]) }
    for (const f of files.filter((f) => f >= '004')) for (const s of read(f)) await db.query(s)
    const { rows } = await db.query<{ level: number; idx: number; hash: Uint8Array }>('select * from log_nodes'); let want = 0; for (let k = 0; n >> k; k++) want += n >> k
    assert.equal(rows.length, want, `jumlah simpul untuk ${n} daun`); for (const r of rows) assert.deepEqual(Buffer.from(r.hash), Buffer.from(tree.at(r.level, r.idx))); await db.close()
  }
})
