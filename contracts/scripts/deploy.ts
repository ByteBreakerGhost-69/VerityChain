/**
 * Pasang VerityAnchor.
 *   RPC_URL=... CHAIN_ID=... APP_ORIGIN=https://situsmu.id OWNER=0x... WRITER=0x... node scripts/deploy.ts
 * Kunci pemasang diminta secara tersembunyi: tidak ditulis ke berkas, riwayat terminal, atau log.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { createPublicClient, createWalletClient, defineChain, encodeDeployData, formatEther, type Hex, http, isAddress } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { periksaJaringan } from './jaringan.ts'

const env = (k: string) => { const v = process.env[k]?.trim(); if (!v) throw new Error(`Isi ${k} dulu`); return v }
async function secret(ask: string) {
  if (!process.stdin.isTTY) { let s = ''; for await (const c of process.stdin) s += c; return s.trim() }
  process.stdout.write(ask); process.stdin.setRawMode(true); process.stdin.setEncoding('utf8')
  let s = ''
  for await (const chunk of process.stdin) {
    for (const ch of chunk as string) { if (ch === '\u0003') process.exit(1); if (ch === '\r' || ch === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stdout.write('\n'); return s.trim() } if (ch === '\u007f') s = s.slice(0, -1); else s += ch }
  }
  return s.trim()
}
async function main() {
  const rpc = env('RPC_URL'), id = Number(env('CHAIN_ID')), origin = env('APP_ORIGIN').replace(/\/$/, ''), owner = env('OWNER'), writer = env('WRITER')
  periksaJaringan(id)
  if (!isAddress(owner) || !isAddress(writer)) throw new Error('OWNER atau WRITER bukan alamat yang benar')
  if (owner.toLowerCase() === writer.toLowerCase()) throw new Error('OWNER dan WRITER harus berbeda: pemilik dipakai untuk mengganti penulis jika kuncinya bocor')
  const { abi, bytecode } = JSON.parse(readFileSync(path.join(import.meta.dirname, '../artifacts/src/VerityAnchor.sol/VerityAnchor.json'), 'utf8'))
  const chain = defineChain({ id, name: 'target', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [rpc] } } })
  const pub = createPublicClient({ chain, transport: http(rpc) }), real = await pub.getChainId()
  if (real !== id) throw new Error(`RPC terhubung ke jaringan ${real}, bukan ${id}`)
  const key = await secret('Kunci privat pemasang (tidak tampil): ')
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error('Kunci harus 0x diikuti 64 digit heksadesimal')
  const account = privateKeyToAccount(key as Hex), logId = `0x${createHash('sha256').update(origin + '/log').digest('hex')}` as Hex, args = [logId, owner, writer]
  const data = encodeDeployData({ abi, bytecode, args }), [gas, price, balance] = await Promise.all([pub.estimateGas({ account, data }), pub.getGasPrice(), pub.getBalance({ address: account.address })])
  console.log(`Jaringan  ${id}\nPemasang  ${account.address} (saldo ${formatEther(balance)})\nPemilik   ${owner}\nPenulis   ${writer}\nLog       ${origin}/log\nPerkiraan ${gas} gas, sekitar ${formatEther(gas * price)} koin jaringan`)
  if (process.stdin.isTTY) { const rl = createInterface({ input: process.stdin, output: process.stdout }), a = await rl.question('Ketik PASANG untuk melanjutkan: '); rl.close(); if (a !== 'PASANG') return console.log('Dibatalkan. Tidak ada yang dikirim.') }
  const hash = await createWalletClient({ account, chain, transport: http(rpc) }).deployContract({ abi, bytecode, args })
  console.log(`Transaksi ${hash}`)
  const r = await pub.waitForTransactionReceipt({ hash })
  if (r.status !== 'success') throw new Error('Pemasangan gagal')
  // Jangan percaya tanda terima saja: baca ulang kontrak yang benar-benar terpasang
  const read = (functionName: string) => pub.readContract({ address: r.contractAddress!, abi, functionName }) as Promise<string>, [l, o, w] = await Promise.all([read('logId'), read('owner'), read('writer')])
  if (l !== logId || o.toLowerCase() !== owner.toLowerCase() || w.toLowerCase() !== writer.toLowerCase()) throw new Error('Kontrak yang terpasang tidak sesuai dengan yang diminta')
  console.log(`\nIsi di server/.env:\nCHAIN_ID=${id}\nCHAIN_CONTRACT=${r.contractAddress!.toLowerCase()}`)
}
main().catch((e) => { console.error('Gagal:', (e as Error).message.split('\n')[0]); process.exitCode = 1 })
