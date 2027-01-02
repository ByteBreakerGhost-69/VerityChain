import { api } from './api'
/**
 * Kunci pemegang. Dibuat di peramban ini dan tidak bisa dikeluarkan (extractable: false): bahkan kode halaman ini
 * hanya bisa meminta tanda tangan, bukan membaca kuncinya. Server hanya menerima kunci publik.
 */
type Pair = { privateKey: CryptoKey; publicKey: CryptoKey }
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('vc-perangkat', 1); r.onupgradeneeded = () => r.result.createObjectStore('kunci'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function store<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  try { return await new Promise<T>((ok, no) => { const tx = db.transaction('kunci', mode), r = f(tx.objectStore('kunci')); tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error) }) } finally { db.close() }
}
const read = (user: string) => store<Pair | undefined>('readonly', (s) => s.get(user))
export const forget = (user: string) => store('readwrite', (s) => s.delete(user)).catch(() => undefined)
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const text = (s: string) => new TextEncoder().encode(s)
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))
const publicOf = async (p: Pair) => { const { kty, crv, x, y } = await crypto.subtle.exportKey('jwk', p.publicKey); return { kty, crv, x, y } }
async function jws(p: Pair, head: object, body: object) {
  const data = `${b64(text(JSON.stringify({ alg: 'ES256', ...head })))}.${b64(text(JSON.stringify(body)))}`
  return `${data}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, p.privateKey, text(data)))}`
}
const now = () => Math.floor(Date.now() / 1000)
async function exported(id: string) { const r = await fetch(`/api/wallet/credentials/${id}/export`, { credentials: 'same-origin' }); if (!r.ok) throw new Error('ekspor gagal'); return (await r.text()).split('~').slice(0, -1) }

export async function bindHere(user: string, credential: string) {
  let p = await read(user)
  if (!p) { p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']) as Pair; const made = p; await store('readwrite', (s) => s.put(made, user)) }
  const { nonce, aud } = await api<{ nonce: string; aud: string }>('GET', '/wallet/holder-nonce')
  await api('POST', `/wallet/credentials/${credential}/bind`, { proof: await jws(p, { typ: 'veritychain-holder+jwt', jwk: await publicOf(p) }, { aud, nonce, iat: now() }) })
}
/** Apakah kredensial ini terikat ke kunci di peramban ini? */
export async function boundHere(user: string, credential: string) {
  const p = await read(user).catch(() => undefined)
  if (!p) return false
  const me = await publicOf(p), cnf = (JSON.parse(unb64((await exported(credential))[0].split('.')[1])) as { cnf?: { jwk: { x: string; y: string } } }).cnf?.jwk
  return !!cnf && cnf.x === me.x && cnf.y === me.y
}
export type Ask = { code: string; audience: string; purpose: string; nonce: string; aud: string; expiresAt: string }
/** SD-JWT+KB (RFC 9901): hanya klaim yang dipilih, lalu ditandatangani untuk permintaan ini saja. */
export async function answer(user: string, credential: string, keys: string[], ask: Ask) {
  const p = await read(user); if (!p) throw new Error('kunci tidak ada')
  const [jwt, ...d] = await exported(credential), sd = [jwt, ...d.filter((x) => keys.includes(JSON.parse(unb64(x))[1])), ''].join('~')
  const kb = await jws(p, { typ: 'kb+jwt' }, { iat: now(), aud: ask.aud, nonce: ask.nonce, sd_hash: b64(await crypto.subtle.digest('SHA-256', text(sd))) })
  return api<{ result: string }>('POST', '/wallet/requests/answer', { code: ask.code, presentation: sd + kb })
}
