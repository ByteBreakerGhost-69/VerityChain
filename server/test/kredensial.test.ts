import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { inflateSync } from 'node:zlib'
import { decodeJwt, importJWK, jwtVerify } from 'jose'
import { verifyAudit } from '../src/audit.ts'
import { sha256 } from '../src/crypto.ts'
import { verifyLog } from '../src/log.ts'
import { checkProof } from '../src/merkle.ts'
import { verifySdJwt } from '../src/sdjwt.ts'
import { PW, world } from './bantu.ts'

const w = await world(), A = await w.issuer('satu'), B = await w.issuer('dua'), nara = await w.signUp('nara@uji.id', 'Nara Wibisana')
after(() => w.db.close())
const check = async (code: string) => (await w.client().post('/verify', { code })).data
const share = async (credentialId: string, keys: string[], c = nara) => (await c.post('/wallet/presentations', { credentialId, audience: 'Galangan Kapal', purpose: 'Lamaran kerja', keys, days: 7 })).data

test('terbit, terima, bagikan sebagian, periksa, tarik', async () => {
  const r = await A.give('nara@uji.id'); assert.equal(r.status, 201); const id = r.data.id
  assert.equal(r.data.claims.find((x: any) => x.key === 'nama').value, null, 'penerbit tidak melihat lagi nilai sensitif')
  assert.equal(r.data.anchored, false); await w.seal()
  const mine = (await nara.get('/wallet')).data.credentials; assert.equal(mine[0].id, id); assert.equal(mine[0].anchored, true); assert.equal(mine[0].claims[0].value, 'Nara Wibisana')
  const pub = await check(id); assert.equal(pub.result, 'valid'); assert.ok(pub.claims.every((c: any) => c.value === null)); assert.ok(!JSON.stringify(pub).includes('Nara'))
  const p = await share(id, ['bidang']); const v = await check(p.code.toLowerCase())
  assert.equal(v.result, 'valid'); assert.deepEqual(v.claims.map((c: any) => c.value), [null, 'Pengelasan', null]); assert.ok(!JSON.stringify(v).includes('Nara')); assert.ok(v.checks.every((c: any) => c.ok))
  await nara.post(`/wallet/presentations/${p.id}/withdraw`); assert.equal((await check(p.code)).result, 'unknown')
  assert.ok(!(await w.mail('nara@uji.id'))!.text.includes('Pengelasan'), 'surel tidak memuat klaim')
})
test('kredensial dikirim sebelum akun ada, lalu masuk ke dompet', async () => {
  const { data } = await A.give('telat@uji.id'); const c = await w.signUp('telat@uji.id', 'Datang Telat')
  assert.deepEqual((await c.get('/wallet')).data.credentials.map((x: any) => x.id), [data.id])
})
test('pengiriman ulang tidak menggandakan, juga saat bersamaan', async () => {
  const k = 'kunci-sama-000000000', rs = await Promise.all([1, 2, 3, 4].map(() => A.give('ganda@uji.id', undefined, k)))
  assert.equal(new Set(rs.map((r) => r.data.id)).size, 1); assert.equal(rs.filter((r) => r.status === 201).length, 1)
  assert.equal((await A.give('lain@uji.id', undefined, k)).status, 409)
})
test('validasi mengikuti templat', async () => {
  const r = await A.give('nara@uji.id', { nama: '', bidang: 'x', gelar: 'Palsu' }); assert.equal(r.status, 422); assert.deepEqual(Object.keys(r.data.error.fields).sort(), ['gelar', 'nama'])
  const t = await A.c.post(`/orgs/${A.org}/templates`, { name: 'Tanpa nama', months: null, fields: [w.FIELDS[1]] }); assert.equal(t.status, 422)
  assert.equal((await A.c.post(`/orgs/${A.org}/templates`, { name: 'Jahat', months: null, fields: [w.FIELDS[0], { ...w.FIELDS[1], key: 'iss' }] })).status, 422)
})
test('versi templat: kredensial lama tidak berubah', async () => {
  const { data: c } = await A.give('nara@uji.id')
  await A.c.post(`/orgs/${A.org}/templates`, { id: A.template.id, name: 'Nama Baru', months: 12, fields: w.FIELDS.map((f) => ({ ...f, label: f.label + ' v2' })) })
  const v = await check(c.id); assert.equal(v.title, 'Sertifikat Uji'); assert.equal(v.claims[1].label, 'Bidang'); assert.equal(v.result, 'valid')
})
test('status: tangguhkan, aktifkan, cabut, tidak bisa kembali', async () => {
  const { data: c } = await A.give('nara@uji.id'), u = `/orgs/${A.org}/credentials/${c.id}/status`, p = await share(c.id, [])
  await A.c.post(u, { status: 'suspended', reason: 'Ditinjau ulang' }); assert.equal((await check(c.id)).result, 'suspended')
  assert.equal((await nara.post('/wallet/presentations', { credentialId: c.id, audience: 'Siapa', purpose: 'Apa saja', keys: [], days: 1 })).status, 409)
  await A.c.post(u, { status: 'active', reason: 'Sudah beres' }); assert.equal((await check(p.code)).result, 'valid')
  assert.equal((await A.c.post(u, { status: 'revoked', reason: 'x' })).status, 422)
  await A.c.post(u, { status: 'revoked', reason: 'Data keliru' }); assert.equal((await check(p.code)).result, 'revoked')
  assert.equal((await A.c.post(u, { status: 'active', reason: 'Coba lagi' })).status, 409)
})
test('tindakan besar meminta kata sandi lagi', async () => {
  const { data: c } = await B.give('nara@uji.id'), u = `/orgs/${B.org}/credentials/${c.id}/status`
  await w.db.q("update sessions set confirmed_at = now() - interval '11 minutes' where user_id = (select id from users where email = 'admin@dua.id')")
  assert.equal((await B.c.post(u, { status: 'revoked', reason: 'Data keliru' })).data.error.code, 'perlu_konfirmasi')
  assert.equal((await B.c.post('/auth/confirm', { password: 'salah' })).status, 403); await B.c.post('/auth/confirm', { password: PW })
  assert.equal((await B.c.post(u, { status: 'revoked', reason: 'Data keliru' })).status, 200)
})
test('isolasi: organisasi lain, pemegang lain, dan tamu', async () => {
  const { data: c } = await A.give('nara@uji.id'), lain = await w.signUp('lain2@uji.id', 'Orang Lain'), tamu = w.client()
  for (const p of ['templates', 'credentials', 'audit', 'members']) { assert.equal((await B.c.get(`/orgs/${A.org}/${p}`)).status, 404, p); assert.equal((await tamu.get(`/orgs/${A.org}/${p}`)).status, 401, p) }
  assert.equal((await B.c.post(`/orgs/${B.org}/credentials/${c.id}/status`, { status: 'revoked', reason: 'Iseng saja' })).status, 404)
  assert.equal((await B.c.post(`/orgs/${B.org}/credentials`, { templateId: A.template.id, email: 'x@uji.id', values: { nama: 'X', bidang: 'Y' } }, { 'idempotency-key': 'kunci-curi-templat-0' })).status, 404)
  assert.equal((await lain.post('/wallet/presentations', { credentialId: c.id, audience: 'Siapa', purpose: 'Apa saja', keys: ['nama'], days: 1 })).status, 404)
  assert.equal((await lain.get(`/wallet/credentials/${c.id}/export`)).status, 404)
  assert.equal((await nara.get('/admin/orgs')).status, 404); assert.equal((await A.c.post(`/admin/orgs/${B.org}/state`, { state: 'dibekukan', reason: 'Iseng saja' })).status, 404)
})
test('peran anggota: undangan, auditor hanya membaca, admin terakhir terjaga', async () => {
  await B.c.post('/auth/confirm', { password: PW }); await B.c.post(`/orgs/${B.org}/members`, { email: 'audit@uji.id', role: 'auditor' })
  const t = await w.token('audit@uji.id'); assert.equal((await nara.post('/invites/accept', { token: t })).status, 400, 'undangan terikat surel')
  const a = await w.signUp('audit@uji.id', 'Si Auditor'); assert.equal((await a.post('/invites/accept', { token: t })).status, 200); assert.equal((await a.post('/invites/accept', { token: t })).status, 400)
  assert.equal((await a.get(`/orgs/${B.org}/audit`)).status, 200); assert.equal((await a.get(`/orgs/${B.org}/members`)).status, 403)
  assert.equal((await a.post(`/orgs/${B.org}/templates`, { name: 'Coba', months: null, fields: w.FIELDS })).status, 403)
  const me = (await B.c.get('/auth/me')).data.user.id; assert.equal((await B.c.del(`/orgs/${B.org}/members/${me}`)).status, 409); assert.equal((await B.c.post(`/orgs/${B.org}/members/${me}/role`, { role: 'auditor' })).status, 409)
})
test('organisasi: belum disetujui dan dibekukan tidak bisa menerbitkan, pengaju tidak menyetujui sendiri', async () => {
  const C = await w.issuer('tiga'), { data: c } = await C.give('nara@uji.id')
  await C.boss.post(`/admin/orgs/${C.org}/state`, { state: 'dibekukan', reason: 'Penyelidikan' })
  assert.equal((await C.give('nara@uji.id')).data.error.code, 'belum_disetujui'); assert.equal((await check(c.id)).result, 'unavailable')
  const { data: o } = await C.boss.post('/orgs', { name: 'Milik Pengelola' }); assert.equal((await C.boss.post(`/admin/orgs/${o.id}/state`, { state: 'terverifikasi', reason: 'Punya saya sendiri' })).data.error.code, 'milik_sendiri')
})
test('putar kunci: lama tetap sah, kunci bocor membatalkan', async () => {
  const K = await w.issuer('kunci'), a = (await K.give('nara@uji.id')).data.id
  await K.c.post(`/orgs/${K.org}/keys/rotate`, { compromised: false }); const b = (await K.give('nara@uji.id')).data.id
  assert.equal((await check(a)).result, 'valid'); assert.equal((await check(b)).result, 'valid')
  await K.c.post(`/orgs/${K.org}/keys/rotate`, { compromised: true }); assert.equal((await check(a)).result, 'valid'); assert.equal((await check(b)).result, 'tampered')
})
test('perubahan langsung di database ketahuan', async () => {
  const ids = []; for (let i = 0; i < 5; i++) ids.push((await A.give('nara@uji.id')).data.id)
  await w.seal(); const q = w.db.q
  await q("update credentials set title = 'Doktor' where id = $1", [ids[0]]); await q("update credentials set expires_at = now() + interval '50 years' where id = $1", [ids[1]])
  await q('update credentials set payload_enc = (select payload_enc from credentials where id = $2) where id = $1', [ids[2], ids[4]])
  await q("update credentials set status = 'revoked' where id = $1", [ids[3]]); for (const id of ids.slice(0, 4)) assert.equal((await check(id)).result, 'tampered', id)
  assert.equal((await check(ids[4])).result, 'valid')
  for (const t of ["update audit set action = 'x'", 'delete from audit', 'delete from log_leaves', "update credential_events set kind = 'issued'", 'truncate audit']) await assert.rejects(q(t))
  assert.deepEqual((await verifyAudit(q)).brokenAt, null); assert.equal((await verifyLog(q)).brokenAt, null)
  await w.db.exec("alter table audit disable trigger audit_tetap; update audit set action = 'Dihapus' where seq = 3; alter table audit enable trigger audit_tetap")
  assert.equal((await verifyAudit(q)).brokenAt, 3)
})
test('database tidak memuat data pribadi dalam teks biasa', async () => {
  const all = JSON.stringify(await w.db.q('select * from credentials')) + JSON.stringify(await w.db.q('select * from audit')) + JSON.stringify(await w.db.q('select * from presentations')) + JSON.stringify(await w.db.q('select * from issuer_keys'))
  const bytes = Buffer.concat((await w.db.q<{ b: Uint8Array }>('select payload_enc || subject_enc as b from credentials')).map((r) => Buffer.from(r.b))).toString('latin1')
  for (const s of ['Nara Wibisana', 'nara@uji.id', 'Pengelasan']) { assert.ok(!all.includes(s), s); assert.ok(!bytes.includes(s), s) }
  assert.ok(!all.includes('"d":'), 'kunci privat tidak terbuka')
})
test('pihak ketiga bisa memeriksa sendiri: JWKS, daftar status, bukti log', async () => {
  const { data: c } = await A.give('nara@uji.id'); await w.seal(); const pub = w.client()
  const sd = (await nara.get(`/wallet/credentials/${c.id}/export`)).data as string, jwt = sd.split('~')[0], body = decodeJwt(jwt) as any, path = (u: string) => new URL(u).pathname
  const meta = (await pub.get('/.well-known/jwt-vc-issuer' + path(body.iss))).data, jwks = (await pub.get(path(meta.jwks_uri))).data
  const key = jwks.keys.find((k: any) => k.kid === JSON.parse(Buffer.from(jwt.split('.')[0], 'base64url').toString()).kid); assert.ok(!key.d)
  assert.equal((await verifySdJwt(sd, key)).claims.nama, 'Nara Wibisana')
  const bit = async () => { const t = (await pub.get(path(body.status.status_list.uri))).data as string, v = await jwtVerify(t, await importJWK(key, 'ES256'), { typ: 'statuslist+jwt' }), b = inflateSync(Buffer.from((v.payload as any).status_list.lst, 'base64url')), i = body.status.status_list.idx; return (b[i >> 2] >> ((i & 3) * 2)) & 3 }
  assert.equal(await bit(), 0); await A.c.post('/auth/confirm', { password: PW }); await A.c.post(`/orgs/${A.org}/credentials/${c.id}/status`, { status: 'revoked', reason: 'Uji daftar' }); assert.equal(await bit(), 1)
  const h = sha256(jwt), p = (await pub.get('/log/proof/' + h.toString('base64url'))).data, b64 = (s: string) => Buffer.from(s, 'base64url')
  assert.ok(checkProof(h, p.index, p.size, p.proof.map(b64), b64(p.root)))
  const lk = (await pub.get('/log/jwks.json')).data.keys[0], st = await jwtVerify(p.statement, await importJWK(lk, 'ES256')); assert.equal((st.payload as any).root, p.root); assert.ok(!lk.d)
})
test('kode: bentuk salah, tidak ada, dan batas laju', async () => {
  assert.equal((await check('halo')).result, 'malformed'); assert.equal((await check('VC-AAAA-BBBB')).result, 'unknown'); assert.equal((await check('PR-AAAA-BBBB-CCCC')).result, 'unknown')
  const s = []; for (let i = 0; i < 70; i++) s.push((await w.client().post('/verify', { code: 'VC-AAAA-BBBB' })).status); assert.ok(s.includes(429))
})
