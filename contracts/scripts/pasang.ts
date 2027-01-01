/**
 * Pemasangan lewat dompet peramban (MetaMask): npm run pasang
 * - Kamu menyetujui transaksi di dompet; kunci dompetmu tidak pernah dibaca halaman ini.
 * - Dompet penulis dibuat di laptop ini dan langsung disimpan di server/, tidak ditampilkan.
 * Bawaannya Base Sepolia (jaringan uji).
 */
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { createPublicClient, encodeDeployData, formatEther, type Hex, http, isHash, parseAbi, parseEther, toHex, TransactionReceiptNotFoundError } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { periksaJaringan } from './jaringan.ts'

const E = process.env, NET = { id: Number(E.CHAIN_ID || 84532), name: E.CHAIN_NAME || 'Base Sepolia', rpc: E.RPC_URL || 'https://sepolia.base.org', explorer: E.CHAIN_EXPLORER ?? 'https://sepolia.basescan.org' }
const SERVER = path.resolve(E.SERVER_DIR || path.join(import.meta.dirname, '../../server')), PORT = Number(E.PORT || 4321), ORIGIN = `http://127.0.0.1:${PORT}`
const ENV = path.join(SERVER, '.env'), DRAFT = path.join(SERVER, `data/pemasangan-${NET.id}.json`), FUND = parseEther('0.0005')
try { periksaJaringan(NET.id) } catch (e) { console.error((e as Error).message); process.exit(1) }
const artifact = path.join(import.meta.dirname, '../artifacts/src/VerityAnchor.sol/VerityAnchor.json')
if (!existsSync(artifact)) { console.error('Kontrak belum dibangun. Jalankan: npm run build'); process.exit(1) }
const { abi, bytecode } = JSON.parse(readFileSync(artifact, 'utf8'))
const VIEW = parseAbi(['function logId() view returns (bytes32)', 'function owner() view returns (address)', 'function writer() view returns (address)'])
const pub = createPublicClient({ transport: http(NET.rpc), cacheTime: 0 })

const lines = () => (existsSync(ENV) ? readFileSync(ENV, 'utf8').split(/\r?\n/) : [])
const get = (k: string) => lines().findLast((l) => l.startsWith(k + '='))?.slice(k.length + 1).trim() ?? ''
const origin = (E.APP_ORIGIN || get('APP_ORIGIN') || 'http://localhost:5173').replace(/\/$/, ''), logId = `0x${createHash('sha256').update(origin + '/log').digest('hex')}` as Hex
if (get('CHAIN_CONTRACT')) { console.error(`server/.env sudah berisi CHAIN_CONTRACT (${get('CHAIN_CONTRACT')}). Kosongkan dulu baris CHAIN_ jika memang ingin memasang kontrak baru.`); process.exit(1) }

/** Tulis lewat berkas sementara supaya tidak ada berkas setengah jadi yang berisi kunci. */
const save = (file: string, text: string) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file + '.baru', text, { mode: 0o600 }); renameSync(file + '.baru', file) }
type Draft = { key: Hex; tx?: Hex; contract?: string }
const draft: Draft = existsSync(DRAFT) ? JSON.parse(readFileSync(DRAFT, 'utf8')) : { key: generatePrivateKey() }
const keep = () => save(DRAFT, JSON.stringify(draft)); keep()
const writer = privateKeyToAccount(draft.key).address
let finished = false

const address = (v: unknown) => { if (typeof v !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(v)) throw new Error('Alamat dompet tidak sah'); return v as Hex }
const routes: Record<string, (b: Record<string, unknown>) => Promise<unknown>> = {
  '/info': async () => ({ net: { ...NET, hex: toHex(NET.id) }, writer, origin, fund: toHex(FUND), tx: draft.tx ?? null, finished }),
  '/rencana': async (b) => {
    const owner = address(b.owner)
    if (owner.toLowerCase() === writer.toLowerCase()) throw new Error('Pemilik dan penulis harus berbeda')
    const data = encodeDeployData({ abi, bytecode, args: [logId, owner, writer] }), [gas, price, have] = await Promise.all([pub.estimateGas({ account: owner, data }), pub.getGasPrice(), pub.getBalance({ address: owner })])
    return { data, gas: toHex((gas * 12n) / 10n), cost: formatEther(gas * price), need: formatEther(gas * price * 2n + FUND), balance: formatEther(have), enough: have >= gas * price * 2n + FUND }
  },
  '/terkirim': async (b) => { if (typeof b.tx !== 'string' || !isHash(b.tx)) throw new Error('Hash transaksi tidak sah'); draft.tx = b.tx as Hex; delete draft.contract; keep(); return {} },
  '/status': async () => {
    const balance = await pub.getBalance({ address: writer })
    if (draft.tx && !draft.contract) {
      const r = await pub.getTransactionReceipt({ hash: draft.tx }).catch((e) => { if (e instanceof TransactionReceiptNotFoundError) return null; throw e })
      if (r) {
        if (r.status !== 'success' || !r.contractAddress) { delete draft.tx; keep(); throw new Error('Pemasangan gagal di jaringan. Tekan Pasang untuk mencoba lagi') }
        // Jangan percaya peramban: cocokkan isi kontrak yang benar-benar terpasang
        const read = (functionName: 'logId' | 'writer') => pub.readContract({ address: r.contractAddress!, abi: VIEW, functionName }), [l, w] = await Promise.all([read('logId'), read('writer')])
        if (l !== logId || (w as string).toLowerCase() !== writer.toLowerCase()) { delete draft.tx; keep(); throw new Error('Transaksi itu bukan kontrak VerityChain untuk server ini') }
        draft.contract = r.contractAddress.toLowerCase(); keep()
      }
    }
    if (draft.contract && balance > 0n && !finished) {
      const set = { CHAIN_NAME: NET.name, CHAIN_ID: String(NET.id), CHAIN_RPC_URL: NET.rpc, CHAIN_CONTRACT: draft.contract, CHAIN_WRITER_KEY: draft.key, CHAIN_EXPLORER: NET.explorer }
      save(ENV, [...lines().filter((l) => l.trim() && !Object.keys(set).some((k) => l.startsWith(k + '='))), ...Object.entries(set).map(([k, v]) => `${k}=${v}`), ''].join('\n'))
      rmSync(DRAFT, { force: true }); finished = true
      console.log(`\nSelesai. Kontrak ${draft.contract} tersimpan di server/.env.\nNyalakan ulang server API, lalu tekan Ctrl+C di sini.`)
    }
    return { contract: draft.contract ?? null, funded: balance > 0n, balance: formatEther(balance), finished }
  },
}
const token = randomBytes(24).toString('base64url'), nonce = randomBytes(16).toString('base64')
const page = readFileSync(path.join(import.meta.dirname, 'pasang.html'), 'utf8').replaceAll('{{nonce}}', nonce)
createServer(async (q, r) => {
  const url = new URL(q.url ?? '/', ORIGIN), json = (s: number, d: unknown) => { r.writeHead(s, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify(d)) }
  // Host diperiksa agar situs lain tidak bisa menyamar lewat DNS
  if (q.headers.host !== `127.0.0.1:${PORT}`) return json(403, { error: 'Ditolak' })
  if (q.method === 'GET' && url.pathname === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'content-security-policy': `default-src 'none'; connect-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'` }); return void r.end(page) }
  const go = routes[url.pathname]
  if (q.method !== 'POST' || !go) return json(404, { error: 'Tidak ada' })
  if (q.headers.origin !== ORIGIN || q.headers['x-token'] !== token) return json(403, { error: 'Buka halaman ini dari tautan di terminal' })
  try { let s = ''; for await (const c of q) { s += c; if (s.length > 4096) throw new Error('Terlalu besar') } json(200, await go(s ? JSON.parse(s) : {})) }
  catch (e) { json(400, { error: ((e as { shortMessage?: string }).shortMessage ?? (e as Error).message).split('\n')[0] }) }
}).listen(PORT, '127.0.0.1', () => console.log(`Jaringan: ${NET.name}\nBuka di peramban yang memiliki MetaMask:\n\n  ${ORIGIN}/#${token}\n\nBiarkan jendela ini terbuka sampai selesai.`))
