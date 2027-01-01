/** Uji terhadap node EVM lokal. Jalankan: npm run test:chain (butuh npm install dan npm run build di contracts/). */
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import path from 'node:path'
import { after, test } from 'node:test'
import { createPublicClient, createTestClient, createWalletClient, http } from 'viem'
import { mnemonicToAccount } from 'viem/accounts'
import { hardhat } from 'viem/chains'

const DIR = path.resolve(import.meta.dirname, '../../contracts'), RPC = 'http://127.0.0.1:18545', PROXY = 'http://127.0.0.1:18546', ORIGIN = 'http://localhost:5173'
const node = spawn(process.execPath, ['node_modules/hardhat/dist/src/cli.js', 'node', '--port', '18545'], { cwd: DIR, stdio: 'ignore' })
// Dompet uji standar yang diketahui umum; hanya bernilai di node lokal
const acc = (i: number) => mnemonicToAccount('test test test test test test test test test test test junk', { addressIndex: i }), owner = acc(1), writer = acc(2)
const keyOf = (a: ReturnType<typeof acc>) => '0x' + Buffer.from(a.getHdKey().privateKey!).toString('hex')
const pub = createPublicClient({ chain: hardhat, transport: http(RPC), cacheTime: 0 }), dev = createTestClient({ chain: hardhat, mode: 'hardhat', transport: http(RPC) })
for (let i = 0; i < 150; i++) { if (await pub.getChainId().catch(() => 0)) break; await new Promise((r) => setTimeout(r, 100)) }

let mode: 'ok' | 'tahan-kirim' | 'mati' = 'ok'
const proxy = createServer(async (q, r) => {
  let b = ''; for await (const c of q) b += c
  if (mode === 'mati' || (mode === 'tahan-kirim' && b.includes('eth_sendRawTransaction'))) { r.writeHead(503); return r.end() }
  const x = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b }); r.writeHead(x.status, { 'content-type': 'application/json' }); r.end(await x.text())
}).listen(18546)
const dep = spawnSync(process.execPath, ['scripts/deploy.ts'], { cwd: DIR, input: keyOf(acc(0)), encoding: 'utf8', env: { ...process.env, RPC_URL: RPC, CHAIN_ID: '31337', APP_ORIGIN: ORIGIN, OWNER: owner.address, WRITER: writer.address } })
const address = dep.stdout.match(/CHAIN_CONTRACT=(0x\w{40})/)?.[1] as `0x${string}`
assert.ok(address, dep.stdout + dep.stderr)
Object.assign(process.env, { APP_ORIGIN: ORIGIN, CHAIN_RPC_URL: PROXY, CHAIN_ID: '31337', CHAIN_CONTRACT: address, CHAIN_WRITER_KEY: keyOf(writer), CHAIN_NAME: 'Rantai lokal', CHAIN_EXPLORER: 'https://penjelajah.uji', CHAIN_CONFIRMATIONS: '3', CHAIN_INTERVAL_MINUTES: '0' })

const { world } = await import('./bantu.ts'), { ABI, anchorTick, verifyChain } = await import('../src/chain.ts')
const w = await world(), A = await w.issuer('rantai'), nara = await w.signUp('nara@rantai.id', 'Nara Wibisana')
after(async () => { node.kill(); proxy.close(); proxy.closeAllConnections(); await w.db.close() })
const check = async (code: string) => { await w.db.q('delete from rate_limits'); return (await w.client().post('/verify', { code })).data }
const chainOf = (v: any) => v.checks.find((c: any) => c.key === 'chain').ok
const give = async () => { const id = (await A.give('nara@rantai.id')).data.id; await w.seal(); return id }
const tick = () => anchorTick(w.db), fails = async (re: RegExp) => assert.rejects(tick(), re)
const rows = () => w.db.q<{ size: number; state: string; hashes: string[]; nonce: number; tx_hash: string }>('select * from chain_anchors order by created_at')
const finish = async () => { await tick(); await dev.mine({ blocks: 3 }); await tick() }
const sent = () => pub.getTransactionCount({ address: writer.address })

test('menunggu konfirmasi, lalu bukti bisa diperiksa langsung di kontrak', async () => {
  const id = await give(); let v = await check(id); assert.equal(v.result, 'valid'); assert.equal(chainOf(v), null)
  await tick(); await tick(); assert.equal(chainOf(await check(id)), null, 'belum cukup konfirmasi')
  await dev.mine({ blocks: 3 }); await tick(); v = await check(id); assert.equal(chainOf(v), true)
  const p = v.chain.proof, call = (entry: string) => pub.readContract({ address, abi: ABI, functionName: 'verify', args: [entry as `0x${string}`, BigInt(p.index), BigInt(p.size), p.proof] })
  assert.equal(await call(p.entry), true); assert.equal(await call('0x' + '11'.repeat(32)), false); assert.match(v.chain.url, /^https:\/\/penjelajah\.uji\/tx\/0x/)
  const t = await pub.getTransaction({ hash: p.tx }); assert.equal(t.input.length, 2 + 8 + 128, 'hanya ukuran dan akar yang masuk ke rantai')
  const kinds = async () => (await nara.get('/wallet')).data.credentials[0].events.map((e: any) => e.kind)
  assert.deepEqual(await kinds(), ['issued', 'logged', 'anchored'])
  await w.db.q("update chain_anchors set block_time = block_time - interval '1 hour'"); assert.deepEqual(await kinds(), ['issued', 'logged', 'anchored'], 'jam rantai tertinggal dari jam server')
  await w.db.q("update chain_anchors set block_time = block_time + interval '1 hour'")
})
test('kode bukti tidak membocorkan sidik yang bisa dipakai melacak pemegang', async () => {
  const id = (await nara.get('/wallet')).data.credentials[0].id, { data } = await nara.post('/wallet/presentations', { credentialId: id, audience: 'Siapa pun', purpose: 'Uji', keys: [], days: 1 })
  const v = await check(data.code); assert.equal(chainOf(v), true); assert.ok(v.chain.url); assert.equal(v.chain.proof, undefined)
})
test('banyak kredensial, satu transaksi', async () => {
  const n = await sent(), ids = []; for (let i = 0; i < 6; i++) ids.push((await A.give('nara@rantai.id')).data.id)
  await w.seal(); await finish(); assert.equal(await sent(), n + 1); for (const id of ids) assert.equal(chainOf(await check(id)), true)
  await tick(); assert.equal(await sent(), n + 1, 'tanpa kredensial baru tidak ada transaksi')
})
test('mati setelah menyimpan tetapi sebelum terkirim: transaksi yang sama dilanjutkan', async () => {
  const id = await give(), n = await sent(); mode = 'tahan-kirim'; await fails(/./); const [a] = (await rows()).slice(-1); assert.equal(a.state, 'terkirim'); assert.equal(await sent(), n)
  mode = 'ok'; await finish(); const [b] = (await rows()).slice(-1); assert.equal(b.tx_hash, a.hashes[0]); assert.equal(await sent(), n + 1); assert.equal(chainOf(await check(id)), true)
})
test('RPC mati: hasil tetap jujur, bukan palsu', async () => {
  const id = await give(); await finish(); mode = 'mati'; const v = await check(id); assert.equal(v.result, 'valid'); assert.equal(chainOf(v), null); await fails(/./)
  mode = 'ok'; assert.equal(chainOf(await check(id)), true)
})
test('transaksi macet diganti dengan biaya lebih tinggi pada nonce yang sama', async () => {
  await dev.setAutomine(false); await give(); await tick(); await w.db.q("update chain_anchors set sent_at = now() - interval '6 minutes' where state = 'terkirim'"); await tick()
  const [a] = (await rows()).slice(-1); assert.equal(a.hashes.length, 2); await dev.mine({ blocks: 4 }); await dev.setAutomine(true); await tick()
  const [b] = (await rows()).slice(-1); assert.equal(b.state, 'selesai'); assert.equal(b.tx_hash, a.hashes[1])
})
test('reorganisasi rantai: catatan yang hilang dikirim ulang', async () => {
  const snap = await dev.snapshot(), id = await give(); await finish(); assert.equal(chainOf(await check(id)), true)
  await dev.revert({ id: snap }); await fails(/hilang dari rantai/); await finish(); assert.equal((await verifyChain(w.db.q))!.brokenAt, null)
})
test('beberapa catatan hilang sekaligus: pulih walau nonce berlubang, dan yang lama tidak dianggap palsu', async () => {
  const snap = await dev.snapshot(), a = await give(); await finish(); const b = await give(); await finish(); await dev.revert({ id: snap })
  await fails(/hilang dari rantai/); const v = await check(a); assert.equal(v.result, 'valid'); await finish(); await dev.mine({ blocks: 3 }); await tick()
  assert.equal(chainOf(await check(a)), true); assert.equal(chainOf(await check(b)), true); assert.equal((await verifyChain(w.db.q))!.brokenAt, null)
})
test('akar di database diubah: ketahuan dari kontrak', async () => {
  const id = await give(); await finish(); const [{ size, root }] = await w.db.q<{ size: number; root: Uint8Array }>('select size, root from log_checkpoints order by size desc limit 1')
  await w.db.q('update log_checkpoints set root = $2 where size = $1', [size, Buffer.alloc(32, 7)]); assert.equal((await check(id)).result, 'tampered'); assert.equal((await verifyChain(w.db.q))!.brokenAt, size)
  await w.db.q('update log_checkpoints set root = $2 where size = $1', [size, root]); assert.equal((await check(id)).result, 'valid')
})
test('kontrak dijeda dan dua server sekaligus', async () => {
  const own = createWalletClient({ account: owner, chain: hardhat, transport: http(RPC) }), abi = [{ type: 'function', name: 'setPaused', inputs: [{ type: 'bool', name: 'v' }], outputs: [], stateMutability: 'nonpayable' }] as const
  await own.writeContract({ address, abi, functionName: 'setPaused', args: [true] }); await give(); const n = await sent(); await fails(/dijeda/); assert.equal(await sent(), n)
  await own.writeContract({ address, abi, functionName: 'setPaused', args: [false] })
  await w.db.q("update leases set holder = gen_random_uuid(), until = now() + interval '1 minute'"); await tick(); assert.equal(await sent(), n, 'server lain sedang bekerja')
  await w.db.q("update leases set until = now() - interval '1 second'"); await finish(); assert.equal(await sent(), n + 1)
})
test('halaman pengelola: status terlihat, kunci penulis tidak', async () => {
  const r = (await A.boss.get('/admin/chain')).data; assert.equal(r.chain.contract, address); assert.ok(Number(r.chain.balance) > 0); assert.ok(!JSON.stringify(r).includes(keyOf(writer).slice(2))); assert.equal((await nara.get('/admin/chain')).status, 404)
})
test('kontrak lebih maju daripada database: berhenti dan memberi peringatan', async () => {
  const wr = createWalletClient({ account: writer, chain: hardhat, transport: http(RPC) }); await wr.writeContract({ address, abi: ABI, functionName: 'anchor', args: [9_999n, ('0x' + '22'.repeat(32)) as `0x${string}`] }); await fails(/tidak cocok dengan database/)
})
