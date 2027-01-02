import './asal-https.ts'
import assert from 'node:assert/strict'
import { createHash, createPrivateKey, generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import { after, test } from 'node:test'
import { clientAuthenticationNone } from '@openid4vc/oauth2'
import { Openid4vciClient } from '@openid4vc/openid4vci'
import { config } from '../src/config.ts'
import { addMonths } from '../src/credentials.ts'
import { TERMS } from '../src/ketentuan.ts'
import { rewrapAll } from '../src/kunci.ts'
import { goodNonce, makeNonce } from '../src/routes/oid4vci.ts'
import { base32, totp } from '../src/totp.ts'
import { PW, world } from './bantu.ts'

const w = await world()
after(() => w.db.close())
const reset = () => w.db.q('delete from rate_limits')
const unbase32 = (s: string) => { let acc = 0, n = 0; const out: number[] = []; for (const c of s) { acc = (acc << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c); n += 5; if (n >= 8) { n -= 8; out.push((acc >> n) & 255) } acc &= (1 << n) - 1 } return Buffer.from(out) }
const step = () => Math.floor(Date.now() / 30_000)

test('TOTP: vektor resmi RFC 6238 dan base32 RFC 4648', () => {
  const s = Buffer.from('12345678901234567890')
  for (const [at, want] of [[59, '287082'], [1111111109, '081804'], [1111111111, '050471'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']] as const) assert.equal(totp(s, Math.floor(at / 30)), want)
  for (const [a, b] of [['f', 'MY'], ['fo', 'MZXQ'], ['foo', 'MZXW6'], ['foob', 'MZXW6YQ'], ['fooba', 'MZXW6YTB'], ['foobar', 'MZXW6YTBOI']]) assert.equal(base32(Buffer.from(a)), b)
})
test('masa berlaku tidak melompat di akhir bulan', () => {
  const at = (s: string, n: number) => addMonths(new Date(s), n).toISOString().slice(0, 10)
  assert.equal(at('2027-01-31T10:00:00Z', 1), '2027-02-28'); assert.equal(at('2028-01-31T10:00:00Z', 1), '2028-02-29'); assert.equal(at('2028-02-29T10:00:00Z', 12), '2029-02-28')
  assert.equal(at('2027-08-31T23:59:59Z', 6), '2028-02-29'); assert.equal(at('2027-12-15T00:00:00Z', 1), '2028-01-15'); assert.equal(addMonths(new Date('2027-01-31T10:20:30Z'), 1).toISOString(), '2027-02-28T10:20:30.000Z')
})

test('dua langkah: aktifkan, masuk, kode sekali pakai, pemulihan, dan matikan', async () => {
  const c = await w.signUp('dua@aman.id', 'Dua Langkah'), lain = w.client(); await lain.post('/auth/login', { email: 'dua@aman.id', password: PW })
  assert.equal((await c.get('/auth/me')).data.user.mfa, false)
  const { data: s } = await c.post('/auth/mfa/setup'), key = unbase32(s.secret); assert.match(s.uri, /^otpauth:\/\/totp\/VerityChain:dua%40aman\.id\?secret=[A-Z2-7]{32}&/)
  // Belum aktif sebelum satu kode benar: salah pindai tidak mengunci siapa pun
  assert.equal((await w.client().post('/auth/login', { email: 'dua@aman.id', password: PW })).status, 200)
  assert.equal((await c.post('/auth/mfa/enable', { code: '000000' })).data.error.code, 'kode_salah')
  const on = await c.post('/auth/mfa/enable', { code: totp(key, step() - 1) }); assert.equal(on.status, 200); assert.equal(on.data.recovery.length, 10)
  assert.equal((await lain.get('/auth/me')).data.user, null, 'sesi tanpa langkah kedua dikeluarkan'); assert.match((await w.mail('dua@aman.id'))!.subject, /dua langkah diaktifkan/)
  assert.equal((await c.post('/auth/mfa/setup')).status, 409)
  await reset(); const x = w.client(), go = (code?: string) => x.post('/auth/login', { email: 'dua@aman.id', password: PW, code })
  assert.equal((await go()).data.error.code, 'perlu_kode'); assert.equal((await x.get('/auth/me')).data.user, null)
  assert.equal((await x.post('/auth/login', { email: 'dua@aman.id', password: 'salah-sama-sekali', code: totp(key, step()) })).data.error.code, 'salah_masuk', 'kata sandi salah tidak membocorkan adanya langkah kedua')
  // Dua permintaan serentak dengan kode yang sama: hanya satu yang menang
  const code = totp(key, step()), both = await Promise.all([w.client(), w.client()].map((k) => k.post('/auth/login', { email: 'dua@aman.id', password: PW, code }))); assert.deepEqual(both.map((r) => r.status).sort(), [200, 401])
  assert.equal((await go(code)).data.error.code, 'kode_salah', 'kode yang sudah dipakai ditolak')
  await reset(); assert.equal((await go(on.data.recovery[0].toLowerCase())).status, 200); assert.equal((await x.get('/auth/me')).data.user.recoveryLeft, 9); assert.equal((await go(on.data.recovery[0])).status, 401)
  // Atur ulang kata sandi tidak melewati langkah kedua
  await reset(); await x.post('/auth/forgot', { email: 'dua@aman.id' }); const t = await w.token('dua@aman.id'); assert.equal((await x.post('/auth/reset', { token: t, password: 'Layar-Baru-7391' })).status, 200); assert.match((await w.mail('dua@aman.id'))!.subject, /sandimu diganti/)
  assert.equal((await x.post('/auth/login', { email: 'dua@aman.id', password: 'Layar-Baru-7391' })).data.error.code, 'perlu_kode')
  assert.equal((await x.post('/auth/login', { email: 'dua@aman.id', password: 'Layar-Baru-7391', code: on.data.recovery[1] })).status, 200)
  assert.equal((await x.post('/auth/mfa/disable', { code: '123456' })).status, 401); assert.equal((await x.post('/auth/mfa/disable', { code: on.data.recovery[2] })).status, 200)
  assert.equal((await w.client().post('/auth/login', { email: 'dua@aman.id', password: 'Layar-Baru-7391' })).status, 200)
})
test('dua langkah: tebakan dibatasi, rahasia tersegel, dan ikut disegel ulang', async () => {
  const c = await w.signUp('tebak2@aman.id', 'Tebak Kode'), { data: s } = await c.post('/auth/mfa/setup'); await c.post('/auth/mfa/enable', { code: totp(unbase32(s.secret), step()) }); await reset()
  const all: number[] = []; for (let i = 0; i < 12; i++) { await w.db.q("delete from rate_limits where key like 'masuk%'"); all.push((await w.client().post('/auth/login', { email: 'tebak2@aman.id', password: PW, code: String(i).padStart(6, '0') })).status) }
  assert.equal(all.filter((x) => x === 200).length, 0); assert.equal(all.at(-1), 429)
  const dump = (await w.db.q<{ x: Uint8Array }>('select totp_enc as x from users where totp_enc is not null')).map((r) => Buffer.from(r.x).toString('latin1')).join(); assert.ok(dump.length > 100 && !dump.includes(s.secret) && !dump.includes(unbase32(s.secret).toString('base64')))
  assert.ok('users.totp_enc' in await rewrapAll(w.db))
})

test('organisasi yang belum disetujui tidak bisa mengirim surel atas namanya', async () => {
  await reset(); const c = await w.signUp('tipu@aman.id', 'Penipu'), { data: o } = await c.post('/orgs', { name: 'Bank Resmi, klik tautan ini' })
  const r = await c.post(`/orgs/${o.id}/members`, { email: 'korban@aman.id', role: 'auditor' }); assert.equal(r.status, 403); assert.equal(r.data.error.code, 'belum_disetujui'); assert.equal(await w.mail('korban@aman.id'), undefined)
})
test('kotak masuk orang tidak bisa dibanjiri lewat pendaftaran', async () => {
  await reset(); const c = w.client(), all: number[] = []
  for (let i = 0; i < 7; i++) { await w.db.q("delete from rate_limits where key like 'daftar:%'"); all.push((await c.post('/auth/register', { email: 'banjir@aman.id', name: 'Orang Lain', password: PW, terms: TERMS })).status) }
  assert.deepEqual(all, [202, 202, 202, 202, 202, 429, 429])
  await reset(); assert.ok((await c.post('/auth/register', { email: 'tanpa@aman.id', name: 'Tanpa Setuju', password: PW })).data.error.fields.terms, 'persetujuan wajib'); assert.ok((await c.post('/auth/register', { email: 'tanpa@aman.id', name: 'Tanpa Setuju', password: PW, terms: '2020-01-01' })).data.error.fields.terms)
})

await reset()
const A = await w.issuer('aman'), nara = await w.signUp('nara@aman.id', 'Nara Wibisana')
test('menerbitkan meminta kata sandi lagi setelah satu jam', async () => {
  await reset(); await w.db.q("update sessions set confirmed_at = now() - interval '61 minutes' where user_id = (select id from users where email = 'admin@aman.id')")
  const r = await A.give('nara@aman.id'); assert.equal(r.status, 403); assert.equal(r.data.error.code, 'perlu_konfirmasi'); await A.c.post('/auth/confirm', { password: PW }); assert.equal((await A.give('nara@aman.id')).status, 201)
})
test('hak atas data: unduh semuanya, perbaiki nama, catat persetujuan', async () => {
  await reset(); assert.equal((await nara.post('/auth/profile', { name: 'N' })).status, 422); assert.equal((await nara.post('/auth/profile', { name: 'Nara W. Baru' })).status, 200); assert.equal((await nara.get('/auth/me')).data.user.name, 'Nara W. Baru')
  const { data: d, headers, status } = await nara.post('/auth/export'); assert.equal(status, 200); assert.match(headers.get('content-disposition')!, /attachment/)
  assert.equal(d.account.email, 'nara@aman.id'); assert.equal(d.account.terms_version, TERMS); assert.ok(d.credentials.length && d.credentials[0].claims.find((x: any) => x.key === 'skor').value === '88', 'pemilik melihat klaim sensitifnya'); assert.ok(d.activity.some((x: any) => x.action === 'Mengubah nama akun'))
  const all = JSON.stringify(d); for (const s of ['password', 'scrypt', 'token', 'totp_enc', 'admin@aman.id']) assert.ok(!all.includes(s), s)
  assert.equal((await w.client().post('/auth/export')).status, 401); await w.db.q("update sessions set confirmed_at = now() - interval '11 minutes' where user_id = $1", [d.account.id]); assert.equal((await nara.post('/auth/export')).data.error.code, 'perlu_konfirmasi'); await nara.post('/auth/confirm', { password: PW })
  await w.db.q('update users set terms_version = null where id = $1', [d.account.id]); assert.equal((await nara.get('/auth/me')).data.user.terms, false); assert.equal((await nara.post('/auth/terms', { version: 'lama' })).status, 422); await nara.post('/auth/terms', { version: TERMS }); assert.equal((await nara.get('/auth/me')).data.user.terms, true)
})
test('pengelola melihat surel macet; orang lain tidak', async () => {
  await reset(); await w.db.q("insert into mail_queue (id, content_enc, attempts) values (gen_random_uuid(), '\\x00', 12)"); const r = await A.boss.get('/admin/status'); assert.equal(r.data.mail.failed, 1); assert.ok(r.data.log.leaves >= 1); assert.equal((await nara.get('/admin/status')).status, 404); await w.db.q('delete from mail_queue where attempts = 12')
})

/* Dompet pihak lain: seluruh alur dijalankan pustaka @openid4vc/openid4vci, bukan kode kami. */
const dompet = () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), { kty, crv, x, y } = publicKey.export({ format: 'jwk' }), jwk = { kty: kty!, crv, x, y }
  const fetch = async (u: any, init: any = {}) => w.app.request(new URL(String(u)).pathname, { method: init.method ?? 'GET', headers: init.headers, body: init.body?.toString() })
  const callbacks = {
    fetch, hash: (d: any, alg: string) => createHash(alg.replace('-', '')).update(typeof d === 'string' ? d : Buffer.from(d)).digest(), generateRandom: (n: number) => randomBytes(n), clientAuthentication: clientAuthenticationNone({ clientId: 'dompet-uji' }), decryptJwe: () => ({ decrypted: false }),
    signJws: (_: unknown, ctx: any) => ({ signature: sign('sha256', ctx.signingInputBytes, { key: createPrivateKey(privateKey.export({ type: 'pkcs8', format: 'pem' })), dsaEncoding: 'ieee-p1363' }).toString('base64url'), signerJwk: jwk }),
  }
  return { client: new Openid4vciClient({ callbacks } as never), signer: { method: 'jwk' as const, publicJwk: jwk, alg: 'ES256' }, jwk }
}
const offer = async () => { await reset(); const { data: c } = await A.give('nara@aman.id'), r = await nara.post(`/wallet/credentials/${c.id}/offer`); assert.equal(r.status, 201, JSON.stringify(r.data)); return { id: c.id as string, ...r.data as { uri: string; pin: string } } }
const wallet = async (uri: string) => { const d = dompet(), credentialOffer = await d.client.resolveCredentialOffer(uri); return { ...d, credentialOffer, issuerMetadata: await d.client.resolveIssuerMetadata(credentialOffer.credential_issuer) } }

test('OpenID4VCI: pustaka dompet pihak lain menerima kredensial yang terikat ke kuncinya', async () => {
  const o = await offer(), d = await wallet(o.uri), id = d.credentialOffer.credential_configuration_ids[0]
  const conf = (d.issuerMetadata.credentialIssuer.credential_configurations_supported as any)[id]; assert.equal(conf.format, 'dc+sd-jwt')
  const { accessTokenResponse: a } = await d.client.retrievePreAuthorizedCodeAccessTokenFromOffer({ credentialOffer: d.credentialOffer, issuerMetadata: d.issuerMetadata, txCode: o.pin } as never) as any
  const { c_nonce } = await d.client.requestNonce({ issuerMetadata: d.issuerMetadata }), { jwt } = await d.client.createCredentialRequestJwtProof({ issuerMetadata: d.issuerMetadata, signer: d.signer, nonce: c_nonce, credentialConfigurationId: id } as never)
  const ask = () => d.client.retrieveCredentials({ issuerMetadata: d.issuerMetadata, accessToken: a.access_token, credentialConfigurationId: id, proofs: { jwt: [jwt] } } as never) as any
  const { credentialResponse: r } = await ask(), text = r.credentials[0].credential as string, body = JSON.parse(Buffer.from(text.split('.')[1], 'base64url').toString())
  assert.deepEqual(body.cnf.jwk, d.jwk); assert.equal(body.iss, d.credentialOffer.credential_issuer); assert.equal(body.vct, conf.vct); assert.equal(body.code, o.id); assert.ok(text.endsWith('~'))
  await assert.rejects(ask(), 'token hanya sekali pakai'); await assert.rejects(d.client.retrievePreAuthorizedCodeAccessTokenFromOffer({ credentialOffer: d.credentialOffer, issuerMetadata: d.issuerMetadata, txCode: o.pin } as never), 'kode hanya sekali pakai')
  assert.equal((await w.client().post('/verify', { code: o.id })).data.result, 'valid'); assert.match((await w.mail('nara@aman.id'))!.subject, /diikat/)
})
test('OpenID4VCI: PIN, token, bukti kunci, dan nonce yang salah ditolak dengan kode galat standar', async () => {
  const o = await offer(), code = JSON.parse(new URL(o.uri.replace('openid-credential-offer://', 'http://x/')).searchParams.get('credential_offer')!), pre = code.grants['urn:ietf:params:oauth:grant-type:pre-authorized_code']['pre-authorized_code']
  const token = async (pin: string, c = pre) => { const r = await w.app.request('/oid4vci/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:pre-authorized_code', 'pre-authorized_code': c, tx_code: pin }).toString() }); return { s: r.status, d: await r.json() as any } }
  const salah = o.pin === '000000' ? '000001' : '000000'; for (let i = 0; i < 5; i++) assert.deepEqual(await token(salah), { s: 400, d: { error: 'invalid_grant' } }); assert.equal((await token(o.pin)).s, 400, 'PIN benar pun ditolak setelah lima tebakan')
  const p = await offer(), d = await wallet(p.uri), id = d.credentialOffer.credential_configuration_ids[0], pre2 = (d.credentialOffer.grants as any)['urn:ietf:params:oauth:grant-type:pre-authorized_code']['pre-authorized_code'], t = (await token(p.pin, pre2)).d.access_token
  const cred = async (body: unknown, bearer = t) => { const r = await w.app.request('/oid4vci/credential', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + bearer }, body: JSON.stringify(body) }); return [r.status, (await r.json() as any).error, r.headers.get('www-authenticate')] }
  const proof = async (nonce: string) => (await d.client.createCredentialRequestJwtProof({ issuerMetadata: d.issuerMetadata, signer: d.signer, nonce, credentialConfigurationId: id } as never)).jwt
  assert.deepEqual(await cred({}, 'x'.repeat(43)), [401, 'invalid_token', 'Bearer error="invalid_token"']); assert.equal((await cred({ credential_configuration_id: 'lain.1' }))[1], 'unknown_credential_configuration'); assert.equal((await cred({ credential_configuration_id: id }))[1], 'invalid_proof')
  assert.equal((await cred({ credential_configuration_id: id, proofs: { jwt: [await proof('nonce-karangan')] } }))[1], 'invalid_nonce')
  const baik = await proof(makeNonce()), [h, , s] = baik.split('.'); assert.equal((await cred({ credential_configuration_id: id, proofs: { jwt: [[h, Buffer.from('{"aud":"x"}').toString('base64url'), s].join('.')] } }))[1], 'invalid_proof')
  // Dicabut setelah ditawarkan: tidak keluar
  await A.c.post('/auth/confirm', { password: PW }); await A.c.post(`/orgs/${A.org}/credentials/${p.id}/status`, { status: 'revoked', reason: 'Uji cabut' }); assert.equal((await cred({ credential_configuration_id: id, proofs: { jwt: [baik] } }))[1], 'credential_request_denied')
  assert.ok(goodNonce(makeNonce())); assert.ok(!goodNonce(makeNonce(Date.now() - 301_000))); assert.ok(!goodNonce('9999999999.a.b'))
})
test('OpenID4VCI: hanya pemilik yang bisa menawarkan, dan metadata tidak membuka templat yang belum terbit', async () => {
  const o = await offer(), lain = await w.signUp('lain@aman.id', 'Orang Lain'); assert.equal((await lain.post(`/wallet/credentials/${o.id}/offer`)).status, 404); assert.equal((await A.c.post(`/wallet/credentials/${o.id}/offer`)).status, 404)
  await A.c.post(`/orgs/${A.org}/templates`, { name: 'Rahasia Internal', months: null, fields: w.FIELDS }); const { slug } = (await w.db.q<{ slug: string }>('select slug from orgs where id = $1', [A.org]))[0], pub = w.client()
  const m = await pub.get('/.well-known/openid-credential-issuer/issuers/' + slug); assert.equal(m.status, 200); assert.equal(m.data.credential_issuer, `${config.origin}/issuers/${slug}`); assert.ok(!JSON.stringify(m.data).includes('Rahasia Internal')); assert.equal((await pub.get('/.well-known/openid-credential-issuer/issuers/tidak-ada')).status, 404)
})
