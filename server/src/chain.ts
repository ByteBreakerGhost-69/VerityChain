import { randomUUID } from 'node:crypto'
import { createPublicClient, createWalletClient, defineChain, encodeFunctionData, fallback, formatEther, type Hex, http, keccak256, parseAbi, parseGwei, TransactionReceiptNotFoundError } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { config } from './config.ts'
import { same, sha256 } from './crypto.ts'
import type { Db, Q } from './db.ts'
import { inclusion, latest } from './log.ts'

export const ABI = parseAbi([
  'function anchor(uint64 size, bytes32 root)', 'function anchors(uint64 size) view returns (bytes32 root, uint64 time)', 'function latestSize() view returns (uint64)',
  'function logId() view returns (bytes32)', 'function writer() view returns (address)', 'function paused() view returns (bool)', 'function verify(bytes32 entry, uint64 index, uint64 size, bytes32[] proof) view returns (bool)',
  'error NotOwner()', 'error NotWriter()', 'error NotCandidate()', 'error Paused()', 'error ZeroValue()', 'error SizeNotIncreasing(uint64 latest, uint64 given)', 'error GrowthTooLarge(uint64 latest, uint64 given)', 'error RolesMustDiffer()',
])
export const logId = () => sha256(config.origin + '/log')
const hex = (b: Uint8Array): Hex => `0x${Buffer.from(b).toString('hex')}`

const cfg = config.chain
const net = cfg && defineChain({ id: cfg.id, name: cfg.name, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: cfg.rpc } } })
const transport = cfg && fallback(cfg.rpc.map((u) => http(u, { timeout: 8_000, retryCount: 1 })))
const pub = cfg && createPublicClient({ chain: net!, transport: transport!, cacheTime: 0 })
const account = cfg && privateKeyToAccount(cfg.key)
const wallet = cfg && createWalletClient({ account: account!, chain: net!, transport: transport! })
export const txUrl = (tx: string | null) => (cfg?.explorer && tx ? `${cfg.explorer}/tx/${tx}` : null)

type Anchor = { id: string; size: number; nonce: number; raw: Hex; hashes: Hex[]; state: string; sent_at: Date; created_at: Date; tx_hash: Hex | null; block_time: Date | null; root: Uint8Array }
const SELECT = 'select a.*, c.root from chain_anchors a join log_checkpoints c on c.size = a.size where a.chain_id = $1 and a.contract = $2'
const mine = () => [cfg!.id, cfg!.contract]
const onChain = async (size: number) => (await pub!.readContract({ address: cfg!.contract, abi: ABI, functionName: 'anchors', args: [BigInt(size)] }))[0]
/** Sama dengan MAX_GROWTH di VerityAnchor.sol */
export const MAX_GROWTH = 1_000_000
const EMPTY = `0x${'0'.repeat(64)}`

/** Pastikan kita terhubung ke jaringan, kontrak, dan log yang benar sebelum menulis apa pun. */
async function guard() {
  const id = await pub!.getChainId()
  if (id !== cfg!.id) throw new Error(`RPC terhubung ke jaringan ${id}, bukan ${cfg!.id}`)
  const read = <F extends 'logId' | 'writer' | 'paused' | 'latestSize'>(functionName: F) => pub!.readContract({ address: cfg!.contract, abi: ABI, functionName })
  const [log, writer, paused, size] = await Promise.all([read('logId'), read('writer'), read('paused'), read('latestSize')])
  if (log !== hex(logId())) throw new Error('Kontrak ini milik log lain. Periksa APP_ORIGIN dan CHAIN_CONTRACT')
  if ((writer as string).toLowerCase() !== account!.address.toLowerCase()) throw new Error('Kunci penulis tidak sama dengan penulis di kontrak')
  if (paused) throw new Error('Kontrak sedang dijeda pemiliknya')
  return Number(size)
}
async function fees(bumpFrom?: Hex) {
  const cap = parseGwei(String(cfg!.maxFeeGwei)), f = await pub!.estimateFeesPerGas()
  let max = f.maxFeePerGas!, tip = f.maxPriorityFeePerGas!
  if (bumpFrom) {
    // Jaringan menolak pengganti yang biayanya naik kurang dari 10%
    const { parseTransaction } = await import('viem'), old = parseTransaction(bumpFrom), up = (v: bigint) => (v * 125n) / 100n + 1n
    if (up(old.maxFeePerGas!) > max) max = up(old.maxFeePerGas!)
    if (up(old.maxPriorityFeePerGas!) > tip) tip = up(old.maxPriorityFeePerGas!)
  }
  if (max > cap) throw new Error(`Biaya jaringan melewati batas ${cfg!.maxFeeGwei} gwei. Menunggu turun`)
  return { maxFeePerGas: max, maxPriorityFeePerGas: tip < max ? tip : max }
}
async function sign(a: { size: number; root: Uint8Array; nonce: number }, bump?: Hex) {
  const data = encodeFunctionData({ abi: ABI, functionName: 'anchor', args: [BigInt(a.size), hex(a.root)] })
  const gas = bump ? 200_000n : ((await pub!.estimateGas({ account: account!, to: cfg!.contract, data })) * 12n) / 10n
  const raw = await wallet!.signTransaction({ to: cfg!.contract, data, nonce: a.nonce, gas, type: 'eip1559', ...(await fees(bump)) })
  return { raw, hash: keccak256(raw) }
}
/** Kirim ulang selalu aman: transaksi bertanda tangan yang sama punya hash dan nonce yang sama. */
const broadcast = (raw: Hex) => pub!.sendRawTransaction({ serializedTransaction: raw }).then(() => {}, (e: Error) => { if (!/already known|already imported|nonce too low|known transaction/i.test(e.message)) throw e })
const receipt = (hash: Hex) => pub!.getTransactionReceipt({ hash }).catch((e) => { if (e instanceof TransactionReceiptNotFoundError) return null; throw e })

async function follow(db: Db, a: Anchor) {
  for (const hash of a.hashes) {
    const r = await receipt(hash)
    if (!r) continue
    if (r.status !== 'success') {
      await db.q("update chain_anchors set state = 'gagal', tx_hash = $2, error = 'Transaksi ditolak kontrak' where id = $1", [a.id, hash])
      throw new Error(`Transaksi ${hash} ditolak kontrak`)
    }
    if (Number((await pub!.getBlockNumber()) - r.blockNumber) + 1 < cfg!.confirmations) return
    if ((await onChain(a.size)) !== hex(a.root)) throw new Error(`Akar di kontrak untuk ukuran ${a.size} tidak sama dengan log`)
    const b = await pub!.getBlock({ blockNumber: r.blockNumber })
    await db.tx(async (q) => {
      await q("update chain_anchors set state = 'selesai', tx_hash = $2, block_number = $3, block_time = $4, error = '' where id = $1", [a.id, hash, String(r.blockNumber), new Date(Number(b.timestamp) * 1000)])
      await q('update log_checkpoints set chain_ref = $2 where size = $1', [a.size, `eip155:${cfg!.id}:${hash}`])
    })
    return
  }
  const used = await pub!.getTransactionCount({ address: account!.address })
  if (used > a.nonce) {
    // Nonce sudah terpakai tetapi belum ada tanda terima: beri RPC waktu, lalu anggap digantikan transaksi lain
    if (Date.now() - +new Date(a.sent_at) < 10 * 60_000) return
    await db.q("update chain_anchors set state = 'gagal', error = 'Nonce dipakai transaksi lain' where id = $1", [a.id])
    return
  }
  // Transaksi sebelum ini ikut hilang akibat reorganisasi, jadi nonce lama tidak akan pernah terpakai
  const gap = used < a.nonce
  if (gap || Date.now() - +new Date(a.sent_at) > 5 * 60_000) {
    const n = await sign(gap ? { ...a, nonce: used } : a, a.raw)
    await db.q('update chain_anchors set raw = $2, hashes = $3::jsonb, nonce = $4, sent_at = now() where id = $1', [a.id, n.raw, JSON.stringify([...a.hashes, n.hash]), gap ? used : a.nonce])
    return broadcast(n.raw)
  }
  return broadcast(a.raw)
}

async function step(db: Db) {
  const size = await guard()
  const [open] = await db.q<Anchor>(`${SELECT} and a.state = 'terkirim'`, mine())
  if (open) return follow(db, open)
  const [last] = await db.q<Anchor>(`${SELECT} and a.state = 'selesai' order by a.size desc limit 1`, mine())
  if (last && (await onChain(last.size)) === EMPTY) {
    // Reorganisasi rantai yang lebih dalam dari batas konfirmasi: kirim lagi yang terakhir.
    // Yang lebih lama tidak perlu, karena akar terbaru sudah mencakup semua sidik sebelumnya
    for (const o of await db.q<Anchor>(`${SELECT} and a.state = 'selesai' and a.size < $3`, [...mine(), last.size])) if ((await onChain(o.size)) === EMPTY) await db.q("update chain_anchors set state = 'gagal', error = 'Hilang akibat reorganisasi rantai' where id = $1", [o.id])
    seen.clear()
    await db.q("update chain_anchors set state = 'terkirim', sent_at = now() where id = $1", [last.id])
    throw new Error(`Catatan ukuran ${last.size} hilang dari rantai dan sedang dikirim ulang`)
  }
  // Kontrak membatasi lonjakan ukuran, jadi log yang sangat panjang dicatat bertahap
  const [cp] = await db.q<{ size: number; root: Uint8Array }>('select size, root from log_checkpoints where size <= $1 order by size desc limit 1', [Math.min(2 ** 31 - 1, size + MAX_GROWTH)])
  if (size > (last?.size ?? 0)) {
    // Kontrak lebih maju dari catatan kita, misalnya setelah database dipulihkan dari cadangan
    const [known] = await db.q<{ root: Uint8Array }>('select root from log_checkpoints where size = $1', [size])
    if (!known || (await onChain(size)) !== hex(known.root)) throw new Error(`Kontrak mencatat log berukuran ${size} yang tidak cocok dengan database. Jangan menerbitkan sebelum diperiksa`)
  }
  if (!cp || cp.size <= size || (last && Date.now() - +new Date(last.created_at) < cfg!.intervalMs)) return
  const nonce = await pub!.getTransactionCount({ address: account!.address, blockTag: 'pending' }), t = await sign({ size: cp.size, root: cp.root, nonce })
  // Disimpan SEBELUM dikirim: jika server mati di antaranya, transaksi yang sama dikirim lagi, bukan transaksi baru
  await db.q('insert into chain_anchors (id, size, chain_id, contract, nonce, raw, hashes) values ($1, $2, $3, $4, $5, $6, $7::jsonb)', [randomUUID(), cp.size, ...mine(), nonce, t.raw, JSON.stringify([t.hash])])
  await broadcast(t.raw)
}
const me = randomUUID()
const seen = new Map<number, string>()
/** Satu langkah pencatatan. Sewa di database menjamin hanya satu server yang mengerjakannya. */
export async function anchorTick(db: Db) {
  if (!cfg) return
  const [got] = await db.q("insert into leases (name, holder, until) values ('rantai', $1, now() + interval '2 minutes') on conflict (name) do update set holder = $1, until = now() + interval '2 minutes' where leases.until < now() or leases.holder = $1 returning 1 as x", [me])
  if (!got) return
  let error = ''
  try { await step(db) } catch (e) { error = ((e as { shortMessage?: string }).shortMessage ?? (e as Error).message).slice(0, 300) }
  const balance = await pub!.getBalance({ address: account!.address }).then(formatEther, () => '')
  await db.q("insert into chain_status (id, error, balance) values (1, $1, $2) on conflict (id) do update set error = $1, balance = case when $2 = '' then chain_status.balance else $2 end, checked_at = now()", [error, balance])
  await db.q("update leases set until = now() where name = 'rantai' and holder = $1", [me])
  if (error) throw new Error(error)
}

/** Bukti bahwa daun `idx` tercakup dalam akar yang benar-benar terbaca dari kontrak. */
export async function chainCheck(q: Q, hash: Uint8Array, idx: number) {
  if (!cfg) return null
  const [a] = await q<Anchor>(`${SELECT} and a.state = 'selesai' and a.size > $3 order by a.size limit 1`, [...mine(), idx])
  if (!a) return { ok: null }
  const p = await inclusion(q, hash, idx, a.size)
  if (p.state !== 'included' || !same(p.root, a.root)) return { ok: false }
  let root = seen.get(a.size)
  if (!root) { try { root = await Promise.race([onChain(a.size), new Promise<never>((_, no) => setTimeout(() => no(new Error('lama')), 3_000).unref())]) } catch { return { ok: null } } }
  // Kontrak tidak bisa menghapus, jadi kosong berarti catatannya belum (atau tidak lagi) ada di rantai, bukan dipalsukan
  if (root === EMPTY) return { ok: null }
  if (root !== hex(a.root)) return { ok: false }
  seen.set(a.size, root)
  return { ok: true, at: a.block_time, network: cfg.name, url: txUrl(a.tx_hash), proof: { chainId: cfg.id, contract: cfg.contract, tx: a.tx_hash, entry: hex(hash), index: p.index, size: a.size, root, proof: p.proof.map(hex) } }
}
export const anchorsFrom = (q: Q, idx: number) => (cfg ? q<Anchor>(`${SELECT} and a.state = 'selesai' and a.size > $3 order by a.size`, [...mine(), idx]) : Promise.resolve([]))
export async function chainInfo(q: Q) {
  if (!cfg) return null
  const [s] = await q<{ error: string; balance: string; checked_at: Date }>('select * from chain_status'), all = await q<Anchor>(`${SELECT} order by a.created_at desc limit 20`, mine()), last = all.find((a) => a.state === 'selesai'), cp = await latest(q)
  return {
    network: cfg.name, chainId: cfg.id, contract: cfg.contract, contractUrl: cfg.explorer ? `${cfg.explorer}/address/${cfg.contract}` : null, writer: account!.address, balance: s?.balance ?? '', error: s?.error ?? '', checkedAt: s?.checked_at ?? null,
    waiting: Math.max(0, (cp?.size ?? 0) - (last?.size ?? 0)), pending: all.some((a) => a.state === 'terkirim'), last: last ? { size: last.size, at: last.block_time, url: txUrl(last.tx_hash), tx: last.tx_hash } : null,
  }
}
/** Bandingkan semua catatan yang sudah selesai dengan isi kontrak. */
export async function verifyChain(q: Q) {
  if (!cfg) return null
  await guard()
  const rows = await q<Anchor>(`${SELECT} and a.state = 'selesai' order by a.size`, mine())
  for (const a of rows) if ((await onChain(a.size)) !== hex(a.root)) return { count: rows.length, brokenAt: a.size }
  return { count: rows.length, brokenAt: null }
}
