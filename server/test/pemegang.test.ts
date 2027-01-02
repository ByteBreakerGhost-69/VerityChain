import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { ES256, digest, generateSalt } from '@sd-jwt/crypto-nodejs'
import { SdJwtVcInstance } from '@sd-jwt/sd-jwt-vc'
import { CompactSign, exportJWK, generateKeyPair, type JWK } from 'jose'
import { config } from '../src/config.ts'
import { sha256 } from '../src/crypto.ts'
import { PW, world } from './bantu.ts'

/** Ikatan pemegang: kredensial hanya bisa dipresentasikan oleh perangkat yang menyimpan kunci privatnya. */
const w = await world(), A = await w.issuer('ikat'), nara = await w.signUp('nara@ikat.id', 'Nara Wibisana'), lain = await w.signUp('lain@ikat.id', 'Orang Lain')
after(() => w.db.close())
type Dev = { priv: CryptoKey; jwk: JWK }
const device = async (): Promise<Dev> => { const k = await generateKeyPair('ES256', { extractable: true }), { kty, crv, x, y } = await exportJWK(k.publicKey); return { priv: k.privateKey, jwk: { kty, crv, x, y } as JWK } }
const now = () => Math.floor(Date.now() / 1000)
const jws = (d: Dev, head: Record<string, unknown>, body: unknown, by = d.priv) => new CompactSign(new TextEncoder().encode(JSON.stringify(body))).setProtectedHeader({ alg: 'ES256', ...head }).sign(by)
type C = typeof nara
async function bind(id: string, d: Dev, c: C = nara, o: Record<string, unknown> = {}, by?: CryptoKey) {
  const { data: n } = await c.get('/wallet/holder-nonce')
  return c.post(`/wallet/credentials/${id}/bind`, { proof: await jws(d, { typ: 'veritychain-holder+jwt', jwk: d.jwk }, { aud: n.aud, nonce: n.nonce, iat: now(), ...o }, by) })
}
const text = async (id: string, c: C = nara) => (await c.get(`/wallet/credentials/${id}/export`)).data as string
const only = (sd: string, keys: string[]) => { const [jwt, ...d] = sd.split('~').slice(0, -1); return [jwt, ...d.filter((x) => keys.includes(JSON.parse(Buffer.from(x, 'base64url').toString())[1])), ''].join('~') }
const kb = (d: Dev, sd: string, ask: { aud: string; nonce: string }, o: Record<string, unknown> = {}, head: Record<string, unknown> = {}) => jws(d, { typ: 'kb+jwt', ...head }, { aud: ask.aud, nonce: ask.nonce, iat: now(), sd_hash: sha256(sd).toString('base64url'), ...o })
const ask = async () => { await w.db.q('delete from rate_limits'); const v = w.client(), { data } = await v.post('/verify/requests', { audience: 'Galangan Kapal', purpose: 'Lamaran kerja' }); return { ...data, result: async () => (await v.post('/verify/requests/result', { code: data.code, secret: data.secret })).data, open: async (c: C = nara) => (await c.post('/wallet/requests/open', { code: data.code })).data } }
const give = async () => { const id = (await A.give('nara@ikat.id')).data.id as string; await w.seal(); return id }

const hp = await device(), id = await give()
test('mengikat: butuh bukti kunci yang segar, dari sesi sendiri, untuk kredensial sendiri', async () => {
  const x = await device(), bad = async (p: Promise<{ status: number }>) => assert.ok([404, 422].includes((await p).status))
  await bad(bind(id, hp, nara, { nonce: 'karangan' })); await bad(bind(id, hp, nara, { aud: 'https://situs-lain.id' })); await bad(bind(id, hp, nara, { iat: now() - 4000 })); await bad(bind(id, hp, nara, {}, x.priv)); await bad(bind(id, hp, lain))
  const { data: n } = await lain.get('/wallet/holder-nonce'); await bad(bind(id, hp, nara, { nonce: n.nonce }))
  await w.db.q("update sessions set confirmed_at = now() - interval '11 minutes'"); assert.equal((await bind(id, hp)).data.error.code, 'perlu_konfirmasi')
  for (const c of [nara, lain, A.c, A.boss]) await c.post('/auth/confirm', { password: PW })
  const before = await text(id); assert.equal((await bind(id, hp)).status, 200); await w.seal(); const after = await text(id)
  const body = JSON.parse(Buffer.from(after.split('.')[1], 'base64url').toString()); assert.deepEqual(body.cnf.jwk, hp.jwk); assert.notEqual(after.split('~')[0], before.split('~')[0])
  assert.equal((await w.client().post('/verify', { code: id })).data.result, 'valid')
  const c = (await nara.get('/wallet')).data.credentials.find((c: any) => c.id === id); assert.equal(c.bound, true); assert.equal(c.claims.length, 3); assert.ok(c.events.some((e: any) => e.kind === 'bound'))
  // Salinan lama yang mungkin sudah bocor sekarang tercatat dicabut di daftar status publik
  const slot = (sd: string) => JSON.parse(Buffer.from(sd.split('.')[1], 'base64url').toString()).status.status_list
  const { inflateSync } = await import('node:zlib'), bit = async (s: { idx: number; uri: string }) => { const t = (await w.client().get(new URL(s.uri).pathname)).data as string, b = inflateSync(Buffer.from(JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).status_list.lst, 'base64url')); return (b[s.idx >> 2] >> ((s.idx & 3) * 2)) & 3 }
  assert.equal(await bit(slot(before)), 1); assert.equal(await bit(slot(after)), 0)
})
test('permintaan bukti: pemegang sah menjawab, pemeriksa hanya melihat klaim yang dibuka', async () => {
  const a = await ask(), o = await a.open(); assert.equal(o.audience, 'Galangan Kapal'); assert.equal((await a.result()).state, 'waiting')
  const sd = only(await text(id), ['bidang']), p = sd + (await kb(hp, sd, o)); assert.ok(!p.includes(Buffer.from('Nara').toString('base64url').slice(0, 5)))
  assert.deepEqual((await nara.post('/wallet/requests/answer', { code: a.code, presentation: p })).data, { result: 'valid' })
  const r = await a.result(); assert.equal(r.state, 'answered'); assert.deepEqual(r.verdict.claims.map((c: any) => c.value), [null, 'Pengelasan', null]); assert.ok(!JSON.stringify(r).includes('Nara')); assert.ok(r.verdict.checks.some((c: any) => c.key === 'holder' && c.ok))
  // Diputar ulang: permintaan yang sama sudah habis, dan nonce lama tidak cocok untuk permintaan baru
  assert.equal((await nara.post('/wallet/requests/answer', { code: a.code, presentation: p })).status, 404)
  const b = await ask(); await b.open(); assert.equal((await nara.post('/wallet/requests/answer', { code: b.code, presentation: p })).status, 422); assert.equal((await b.result()).state, 'waiting')
  assert.equal((await w.client().post('/verify/requests/result', { code: a.code, secret: 'tebakan' })).status, 404, 'hasil hanya untuk peminta')
})
test('penolakan: kunci lain, tanpa bukti, diubah, kedaluwarsa, penerima lain, pencuri', async () => {
  const a = await ask(), o = await a.open(), sd = only(await text(id), ['bidang']), x = await device()
  const no = async (presentation: string, why: string, c: C = nara) => { await w.db.q('delete from rate_limits'); assert.equal((await c.post('/wallet/requests/answer', { code: a.code, presentation })).status, 422, why) }
  await no(sd, 'tanpa bukti pemegang'); await no(sd + (await kb(x, sd, o)), 'kunci lain'); await no(sd + (await kb(hp, sd, o, { nonce: 'lain' })), 'nonce'); await no(sd + (await kb(hp, sd, o, { aud: 'https://pemeriksa-lain.id' })), 'penerima')
  await no(sd + (await kb(hp, sd, o, { iat: now() - 3600 })), 'kedaluwarsa'); await no(sd + (await kb(hp, sd, o, { iat: now() + 3600 })), 'dari masa depan'); await no(sd + (await kb(hp, sd, o, {}, { typ: 'JWT' })), 'tipe header')
  const more = only(await text(id), ['bidang', 'nama']); await no(more + (await kb(hp, sd, o)), 'klaim ditambah setelah ditandatangani')
  const fake = sd.split('~')[0] + '~' + Buffer.from(JSON.stringify(['garam', 'bidang', 'Dokter'])).toString('base64url') + '~'; await no(fake + (await kb(hp, fake, o)), 'klaim palsu')
  const [h, , s] = sd.split('~')[0].split('.'), body = JSON.parse(Buffer.from(sd.split('.')[1], 'base64url').toString()), forged = [h, Buffer.from(JSON.stringify({ ...body, cnf: { jwk: x.jwk } })).toString('base64url'), s].join('.') + '~'; await no(forged + (await kb(x, forged, o)), 'cnf diganti')
  const none = Buffer.from('{"alg":"none","typ":"dc+sd-jwt"}').toString('base64url') + '.' + sd.split('.')[1] + '.~'; await no(none + (await kb(hp, none, o)), 'alg none')
  await no('bukan~token~', 'rusak'); await no('~~', 'kosong'); await no(sd + (await kb(hp, sd, o)), 'salinan dipakai akun lain', lain)
  assert.equal((await a.result()).state, 'waiting', 'penolakan tidak menghabiskan permintaan')
})
test('tanpa ikatan tidak bisa menjawab; dicabut dan kedaluwarsa terlihat', async () => {
  const plain = await give(), a = await ask(), o = await a.open(), sd = only(await text(plain), [])
  assert.equal((await nara.post('/wallet/requests/answer', { code: a.code, presentation: sd + (await kb(hp, sd, o)) })).status, 422)
  await A.c.post(`/orgs/${A.org}/credentials/${plain}/status`, { status: 'revoked', reason: 'Uji cabut' }); assert.equal((await bind(plain, hp)).status, 409)
  const gone = await give(); assert.equal((await bind(gone, hp)).status, 200); await w.seal(); await A.c.post(`/orgs/${A.org}/credentials/${gone}/status`, { status: 'revoked', reason: 'Uji cabut' })
  const s2 = only(await text(gone), []); assert.equal((await nara.post('/wallet/requests/answer', { code: a.code, presentation: s2 + (await kb(hp, s2, o)) })).data.result, 'revoked'); assert.equal((await a.result()).verdict.result, 'revoked')
  const late = await ask(); await late.open(); await w.db.q("update verify_requests set expires_at = now() - interval '1 second'"); assert.equal((await late.result()).state, 'expired'); assert.equal((await nara.post('/wallet/requests/open', { code: late.code })).status, 404)
})
test('pindah perangkat: kunci lama langsung tidak berlaku', async () => {
  const c = await give(), baru = await device(); await bind(c, hp); await w.seal(); const lama = only(await text(c), []); assert.equal((await bind(c, baru)).status, 200); await w.seal()
  const a = await ask(), o = await a.open(); assert.equal((await nara.post('/wallet/requests/answer', { code: a.code, presentation: lama + (await kb(hp, lama, o)) })).status, 422)
  const sd = only(await text(c), []); assert.equal((await nara.post('/wallet/requests/answer', { code: a.code, presentation: sd + (await kb(baru, sd, o)) })).data.result, 'valid')
})
test('isi yang sudah diubah di database tidak bisa disahkan lewat pengikatan', async () => {
  const c = await give(); await w.db.q("update credentials set title = 'Doktor' where id = $1", [c]); assert.equal((await bind(c, hp)).status, 409)
})

test('interoperabilitas: @sd-jwt/sd-jwt-vc memeriksa kredensial, ikatan, status, dan metadata kami', async () => {
  await w.db.q('delete from rate_limits')
  const pub = w.client(), get = async (u: string) => { const r = await pub.get(new URL(u).pathname); assert.equal(r.status, 200, u); return r.data }, c = await give(); await bind(c, hp); await w.seal(); const full = await text(c)
  const head = JSON.parse(Buffer.from(full.split('.')[0], 'base64url').toString()), body = JSON.parse(Buffer.from(full.split('.')[1], 'base64url').toString())
  const meta = await get(body.iss.replace('/issuers/', '/.well-known/jwt-vc-issuer/issuers/')); assert.equal(meta.issuer, body.iss)
  const key = (await get(meta.jwks_uri)).keys.find((k: any) => k.kid === head.kid), verifier = await ES256.getVerifier(key), seen: string[] = []
  const kbVerifier = async (data: string, sig: string, p: any) => (await ES256.getVerifier(p.cnf.jwk))(data, sig)
  const lib = new SdJwtVcInstance({ verifier, kbVerifier, statusVerifier: verifier, hasher: digest, hashAlg: 'sha-256', saltGenerator: generateSalt, kbSigner: await ES256.getSigner(await exportJWK(hp.priv)), kbSignAlg: 'ES256', loadTypeMetadataFormat: true,
    statusListFetcher: async (u: string) => { seen.push(u); return get(u) }, vctFetcher: async (u: string) => { seen.push(u); return get(u) } } as never)
  const all = await lib.verify(full as never) as any; assert.equal(all.payload.nama, 'Nara Wibisana'); assert.ok(seen.includes(body.vct) && seen.includes(body.status.status_list.uri), 'metadata dan status benar-benar diambil')
  // Dompet pihak ketiga membuat presentasi, server kami menerimanya
  const a = await ask(), o = await a.open(), p = await lib.present(full as never, { bidang: true } as never, { kb: { payload: { iat: now(), aud: o.aud, nonce: o.nonce } } } as never) as string
  assert.ok((await lib.verify(p as never, { keyBindingNonce: o.nonce } as never) as any).kb); await assert.rejects(lib.verify(p as never, { keyBindingNonce: 'lain' } as never))
  const r = await nara.post('/wallet/requests/answer', { code: a.code, presentation: p }); assert.equal(r.data.result, 'valid', JSON.stringify(r.data)); assert.deepEqual((await a.result()).verdict.claims.map((x: any) => x.value), [null, 'Pengelasan', null])
  await A.c.post(`/orgs/${A.org}/credentials/${c}/status`, { status: 'revoked', reason: 'Uji cabut' }); await assert.rejects(lib.verify(full as never), 'pencabutan terbaca pihak ketiga')
})
test('metadata jenis: lengkap, publik, tanpa isian internal; penerbit beku tidak dilayani', async () => {
  await w.db.q('delete from rate_limits'); const pub = w.client(), u = `/vct/${A.template.id}/1`, { data: m, headers } = await pub.get(u)
  assert.equal(m.vct, config.origin + u); assert.equal(headers.get('access-control-allow-origin'), '*'); assert.match(headers.get('content-type')!, /application\/json/)
  assert.deepEqual(m.claims[0], { path: ['nama'], display: [{ locale: 'und', label: 'Nama lengkap' }], mandatory: true, sd: 'always' }); assert.ok(!('note' in m) && !JSON.stringify(m).includes('sample'))
  for (const x of [`/vct/${A.template.id}/99`, `/vct/${A.template.id}/0`, `/vct/${A.template.id}/abc`, '/vct/bukan-uuid/1', `/vct/${A.org}/1`]) assert.equal((await pub.get(x)).status, 404, x)
  const B = await w.issuer('beku'), { data: c } = await B.give('nara@ikat.id'), iss = new URL(JSON.parse(Buffer.from((await text(c.id)).split('.')[1], 'base64url').toString()).iss).pathname
  assert.equal((await pub.get(iss + '/jwks.json')).status, 200); await B.boss.post(`/admin/orgs/${B.org}/state`, { state: 'dibekukan', reason: 'Penyelidikan' })
  for (const x of [iss + '/jwks.json', '/.well-known/jwt-vc-issuer' + iss, `/vct/${B.template.id}/1`]) assert.equal((await pub.get(x)).status, 404, x)
})
