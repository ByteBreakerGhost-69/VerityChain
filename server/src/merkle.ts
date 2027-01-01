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

/** Simpul lengkap: `level` 0 adalah daun, dan simpul `idx` mencakup 2^level daun mulai dari idx * 2^level. */
export type Spot = [level: number, idx: number]
type Get = (level: number, idx: number) => Uint8Array
const whole = (a: number, b: number): Spot | null => { const n = b - a, k = Math.log2(n); return Number.isInteger(k) && a % n === 0 ? [k, a / n] : null }
/** Simpul lengkap yang dibutuhkan untuk menghitung subpohon [a, b). Paling banyak O(log n). */
export function cover(a: number, b: number): Spot[] { const w = whole(a, b); if (w) return [w]; const m = a + cut(b - a); return [...cover(a, m), ...cover(m, b)] }
export function fold(get: Get, a: number, b: number): Uint8Array { const w = whole(a, b); if (w) return get(...w); const m = a + cut(b - a); return node(fold(get, a, m), fold(get, m, b)) }
/** Rentang daun untuk tiap langkah bukti inklusi, dari bawah ke atas. */
export function path(i: number, size: number): [number, number][] {
  const out: [number, number][] = []
  let a = 0, b = size
  while (b - a > 1) { const m = a + cut(b - a); if (i < m) { out.push([m, b]); b = m } else { out.push([a, m]); a = m } }
  return out.reverse()
}
/** Simpul baru yang menjadi lengkap setelah daun `idx` ditambahkan. `left` mengambil saudara kirinya. */
export function grow(idx: number, data: Uint8Array, left: Get): { level: number; idx: number; hash: Uint8Array }[] {
  const out = [{ level: 0, idx, hash: leafHash(data) as Uint8Array }]
  for (let k = 0, i = idx; i & 1; k++, i >>= 1) out.push({ level: k + 1, idx: i >> 1, hash: node(left(k, i - 1), out[k].hash) })
  return out
}
export const siblings = (idx: number): Spot[] => { const out: Spot[] = []; for (let k = 0, i = idx; i & 1; k++, i >>= 1) out.push([k, i - 1]); return out }

/** Pohon di memori untuk pemeriksaan menyeluruh. Hanya bisa ditambah. */
export class Tree {
  private levels: Uint8Array[][] = [[]]
  private get = (k: number, i: number) => this.levels[k][i]
  get size() { return this.levels[0].length }
  at(level: number, idx: number) { return this.levels[level][idx] }
  add(data: Uint8Array) { for (const n of grow(this.size, data, this.get)) (this.levels[n.level] ??= [])[n.idx] = n.hash }
  root(size: number) { if (size < 1 || size > this.size) throw new Error('ukuran pohon salah'); return fold(this.get, 0, size) }
  proof(i: number, size: number) {
    if (size > this.size || i < 0 || i >= size) throw new Error('posisi salah')
    return path(i, size).map(([a, b]) => fold(this.get, a, b))
  }
}
