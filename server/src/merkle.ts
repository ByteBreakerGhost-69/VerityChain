import { sha256, same } from './crypto.ts'

/** Pohon Merkle RFC 6962. Awalan berbeda untuk daun dan simpul mencegah keduanya tertukar. */
export const leafHash = (data: Uint8Array) => sha256(new Uint8Array([0]), data)
const node = (a: Uint8Array, b: Uint8Array) => sha256(new Uint8Array([1]), a, b)
const cut = (n: number) => { let k = 1; while (k * 2 < n) k *= 2; return k }

export function rootOf(l: Uint8Array[], a = 0, b = l.length): Buffer {
  const n = b - a
  if (n === 0) return sha256('')
  if (n === 1) return leafHash(l[a])
  const k = cut(n)
  return node(rootOf(l, a, a + k), rootOf(l, a + k, b))
}
export function proofOf(l: Uint8Array[], i: number, a = 0, b = l.length): Buffer[] {
  const n = b - a
  if (n <= 1) return []
  const k = cut(n)
  return i < k ? [...proofOf(l, i, a, a + k), rootOf(l, a + k, b)] : [...proofOf(l, i - k, a + k, b), rootOf(l, a, a + k)]
}
/** Verifikasi bukti inklusi (RFC 9162, 2.1.3.2). */
export function checkProof(data: Uint8Array, i: number, size: number, proof: Uint8Array[], root: Uint8Array) {
  if (i < 0 || i >= size) return false
  let f = i, s = size - 1, r: Uint8Array = leafHash(data)
  for (const p of proof) {
    if (s === 0) return false
    if (f & 1 || f === s) { r = node(p, r); if (!(f & 1)) while (f !== 0 && !(f & 1)) { f >>= 1; s >>= 1 } }
    else r = node(r, p)
    f >>= 1; s >>= 1
  }
  return s === 0 && same(r, root)
}

/** Pohon yang menyimpan semua subpohon penuh, jadi akar dan bukti dihitung dalam O(log² n). Hanya bisa ditambah. */
export class Tree {
  private levels: Uint8Array[][] = [[]]
  get size() { return this.levels[0].length }
  add(data: Uint8Array) {
    let h: Uint8Array = leafHash(data)
    for (let k = 0; ; k++) {
      const row = (this.levels[k] ??= [])
      row.push(h)
      if (row.length % 2) return
      h = node(row[row.length - 2], h)
    }
  }
  private range(a: number, b: number): Uint8Array {
    const n = b - a, k = Math.log2(n)
    if (Number.isInteger(k) && a % n === 0) return this.levels[k][a / n]
    const m = cut(n)
    return node(this.range(a, a + m), this.range(a + m, b))
  }
  root(size: number) { if (size < 1 || size > this.size) throw new Error('ukuran pohon salah'); return this.range(0, size) }
  proof(i: number, size: number) {
    if (size > this.size || i < 0 || i >= size) throw new Error('posisi salah')
    const out: Uint8Array[] = []
    let a = 0, b = size
    while (b - a > 1) { const m = a + cut(b - a); if (i < m) { out.push(this.range(m, b)); b = m } else { out.push(this.range(a, m)); a = m } }
    return out.reverse()
  }
}
