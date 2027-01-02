import './asal-https.ts'
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { digest, ES256, generateSalt } from '@sd-jwt/crypto-nodejs'
import { SdJwtVcInstance } from '@sd-jwt/sd-jwt-vc'
import { average, checkAverage, isValue, parseValue } from '../src/klaim.ts'
import { world } from './bantu.ts'

const w = await world()
after(() => w.db.close())
const mk = (name: string, credits: number, grade: string, point: number, code = 'IF1') => ({ code, name, credits, grade, point })
const NILAI = [mk('Algoritma', 4, 'A', 4), mk('Basis Data', 3, 'B+', 3.3), mk('Kalkulus', 3, 'C', 2)] // (16 + 9,9 + 6) / 10 = 3,19
const A = await w.issuer('ijazah'), nara = await w.signUp('nara@ijazah.id', 'Nara Wibisana')
const f = (key: string, label: string, type?: string, sensitive = true, required = true) => ({ key, label, required, sensitive, sample: '', ...(type && { type }) })
const TRANSKRIP = { name: 'Salinan digital transkrip', months: null, kind: 'transkrip', fields: [f('nama', 'Nama lengkap'), f('tanggal_lahir', 'Tanggal lahir', 'date'), f('daftar_nilai', 'Daftar nilai', 'courses'), f('ipk', 'IPK', undefined, false)] }
const buat = async (b: object) => { await w.db.q('delete from rate_limits'); return A.c.post(`/orgs/${A.org}/templates`, b) }
const T = (await buat(TRANSKRIP)).data; let n = 0
const terbit = async (values: object, tpl = T.id) => { await w.db.q('delete from rate_limits'); return A.c.post(`/orgs/${A.org}/credentials`, { templateId: tpl, email: 'nara@ijazah.id', values }, { 'idempotency-key': `ijazah-uji-${++n}-0000000000` }) }
const BAIK = { nama: 'Nara Wibisana', tanggal_lahir: '2004-02-29', daftar_nilai: NILAI, ipk: '3,19' }

test('rata-rata: SKS menjadi bobot, tanpa galat pecahan', () => {
  assert.equal(average(NILAI), 319); assert.equal(average([mk('x', 2, 'A', 4), mk('y', 2, 'AB', 3.5)]), 375); assert.equal(average([mk('x', 1, 'A-', 3.7), mk('y', 1, 'B+', 3.3), mk('z', 1, 'B-', 2.7)]), 323)
  assert.equal(average([{ name: 'a', score: 87.5 }, { name: 'b', score: 90 }]), 8875); assert.equal(average([mk('skripsi', 0, 'A', 4)]), null)
  const F = TRANSKRIP.fields as never, cek = (ipk: string) => checkAverage(F, new Map<string, any>([['daftar_nilai', NILAI], ['ipk', ipk]]))
  for (const ok of ['3.19', '3,19', '3,18', '3.2']) assert.equal(cek(ok), null, ok); for (const no of ['3,17', '3.21', '4', 'cum laude', '3,190']) assert.equal(cek(no)![0], 'ipk', no)
})
test('isian: tanggal harus ada di kalender, baris nilai harus lengkap dan dalam rentang', () => {
  const baik = (t: any, v: unknown) => 'value' in parseValue(t, v)
  assert.ok(baik('date', '2024-02-29')); for (const d of ['2023-02-29', '2024-13-01', '29-02-2024', 'kemarin']) assert.ok(!baik('date', d), d)
  for (const r of [mk('', 3, 'A', 4), mk('x', -1, 'A', 4), mk('x', 3, '', 4), mk('x', 3, 'A', 4.1), mk('x', 3, 'A', 3.333), { ...mk('x', 3, 'A', 4), lain: 'y' }, 'teks', null]) assert.ok(!baik('courses', [r]), JSON.stringify(r))
  assert.ok(baik('subjects', [{ name: 'Matematika', score: 100 }])); assert.ok(!baik('subjects', [{ name: 'Matematika', score: 101 }])); assert.ok(!baik('text', NILAI)); assert.ok(!baik('courses', 'teks')); assert.ok(!baik('courses', Array(121).fill(NILAI[0])))
  assert.ok(isValue('x') && isValue(NILAI)); for (const v of [1, null, {}, [1], [{ _sd: 'x' }], [{ '...': 'x' }], [{ a: { b: 1 } }], [[1]]]) assert.ok(!isValue(v), JSON.stringify(v))
})
test('terbit: daftar nilai tersimpan terstruktur, dan IPK yang tidak cocok ditolak', async () => {
  const r = await terbit(BAIK); assert.equal(r.status, 201, JSON.stringify(r.data)); assert.equal(r.data.kind, 'transkrip'); assert.equal(r.data.claims.find((c: any) => c.key === 'daftar_nilai').value, null, 'penerbit tidak menerima nilai sensitif kembali')
  for (const [v, key] of [[{ ...BAIK, ipk: '3,90' }, 'ipk'], [{ ...BAIK, tanggal_lahir: '2004-02-30' }, 'tanggal_lahir'], [{ ...BAIK, daftar_nilai: [] }, 'daftar_nilai'], [{ ...BAIK, daftar_nilai: [{ name: 'x' }] }, 'daftar_nilai'], [{ ...BAIK, nama: NILAI }, 'nama']] as const) { const x = await terbit(v); assert.equal(x.status, 422); assert.ok(x.data.error.fields[key], key + JSON.stringify(x.data)) }
  const isi = (await nara.get('/wallet')).data.credentials[0].claims; assert.deepEqual(isi.find((c: any) => c.key === 'daftar_nilai').value, NILAI); assert.equal(isi.find((c: any) => c.key === 'tanggal_lahir').type, 'date')
  const polos = (await w.db.q<{ x: Uint8Array }>('select payload_enc as x from credentials')).map((c) => Buffer.from(c.x).toString('latin1')).join(); assert.ok(!polos.includes('Basis Data') && !polos.includes(Buffer.from('Basis Data').toString('base64').slice(0, 10)))
})
test('berbagi: daftar nilai dibuka utuh atau tertutup utuh, IPK bisa dibuka sendiri', async () => {
  await w.seal(); const { data: c } = await terbit(BAIK), bagi = async (keys: string[]) => (await w.client().post('/verify', { code: (await nara.post('/wallet/presentations', { credentialId: c.id, audience: 'Galangan', purpose: 'Lamaran kerja', keys, days: 1 })).data.code })).data
  const a = await bagi(['ipk']), nilai = (v: any, k: string) => v.claims.find((x: any) => x.key === k).value; assert.equal(a.result, 'valid'); assert.equal(a.kind, 'transkrip'); assert.equal(nilai(a, 'ipk'), '3,19'); assert.equal(nilai(a, 'daftar_nilai'), null); assert.ok(!JSON.stringify(a).includes('Kalkulus'))
  assert.deepEqual(nilai(await bagi(['daftar_nilai']), 'daftar_nilai'), NILAI)
})
test('satu nilai diubah di database: ketahuan', async () => {
  const { data: c } = await terbit(BAIK), { seal, unseal } = await import('../src/crypto.ts'), [r] = await w.db.q<{ x: Uint8Array }>('select payload_enc as x from credentials where id = $1', [c.id]), [jwt, ...d] = unseal(r.x, 'payload:' + c.id).split('~').slice(0, -1)
  const ubah = d.map((x) => { const v = JSON.parse(Buffer.from(x, 'base64url').toString()); if (v[1] !== 'daftar_nilai') return x; v[2][2].grade = 'A'; return Buffer.from(JSON.stringify(v)).toString('base64url') })
  await w.db.q('update credentials set payload_enc = $2 where id = $1', [c.id, seal([jwt, ...ubah, ''].join('~'), 'payload:' + c.id)]); const { data: p } = await nara.post('/wallet/presentations', { credentialId: c.id, audience: 'Uji', purpose: 'Lamaran kerja', keys: ['daftar_nilai'], days: 1 }); assert.equal((await w.client().post('/verify', { code: p.code })).data.result, 'tampered')
})
test('interoperabilitas: pustaka pihak lain membaca daftar nilai sebagai data, bukan teks', async () => {
  const { data: c } = await terbit(BAIK); await w.seal(); const teks = (await nara.get(`/wallet/credentials/${c.id}/export`)).data as string, head = JSON.parse(Buffer.from(teks.split('.')[0], 'base64url').toString()), body = JSON.parse(Buffer.from(teks.split('.')[1], 'base64url').toString()), pub = w.client(), get = async (u: string) => (await pub.get(new URL(u).pathname)).data
  const verifier = await ES256.getVerifier((await get(body.iss + '/jwks.json')).keys.find((k: any) => k.kid === head.kid)), lib = new SdJwtVcInstance({ verifier, statusVerifier: verifier, hasher: digest, hashAlg: 'sha-256', saltGenerator: generateSalt, statusListFetcher: get, vctFetcher: get } as never)
  assert.deepEqual((await lib.verify(teks as never) as any).payload.daftar_nilai, NILAI); assert.match((await get(body.vct)).description, /pendamping/)
})
test('templat: satu daftar nilai, nama tetap teks, dan templat lama tetap jalan', async () => {
  assert.equal((await buat({ ...TRANSKRIP, fields: [...TRANSKRIP.fields, f('lagi', 'Lagi', 'subjects')] })).status, 422); assert.equal((await buat({ ...TRANSKRIP, fields: [f('nama', 'Nama', 'date')] })).status, 422); assert.equal((await buat({ ...TRANSKRIP, kind: 'sertifikat' })).status, 422)
  assert.equal(A.template.kind, ''); assert.equal((await A.give('nara@ijazah.id')).status, 201)
})
test('sekolah: rata-rata dicocokkan dengan nilai mata pelajaran', async () => {
  const t = (await buat({ name: 'Transkrip sekolah', months: null, kind: 'transkrip', fields: [f('nama', 'Nama lengkap'), f('daftar_nilai', 'Daftar nilai', 'subjects'), f('rata_rata', 'Rata-rata', undefined, false, false)] })).data.id, v = { nama: 'Nara', daftar_nilai: [{ name: 'Matematika', score: 88 }, { name: 'Fisika', score: 91.5 }] }
  assert.equal((await terbit({ ...v, rata_rata: '89,75' }, t)).status, 201); assert.equal((await terbit(v, t)).status, 201, 'rata-rata opsional'); assert.ok((await terbit({ ...v, rata_rata: '95' }, t)).data.error.fields.rata_rata)
})
