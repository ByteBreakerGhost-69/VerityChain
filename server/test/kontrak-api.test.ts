import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { world } from './bantu.ts'

const w = await world()
after(() => w.db.close())
const doc = JSON.parse(readFileSync(new URL('../../docs/api/openapi.json', import.meta.url), 'utf8')), ops = Object.entries<any>(doc.paths).flatMap(([p, ms]) => Object.entries<any>(ms).map(([m, op]) => ({ m: m.toUpperCase(), p, op })))

test('OpenAPI memuat semua rute server, tidak kurang dan tidak lebih', () => {
  const real = new Set(w.app.routes.filter((r) => r.method !== 'ALL' && !r.path.includes('*')).map((r) => `${r.method} ${r.path.replace(/:(\w+)/g, '{$1}').replace(/(.)\/$/, '$1')}`)), said = new Set(ops.map((o) => `${o.m} ${o.p}`))
  assert.deepEqual([...real].filter((x) => !said.has(x)), [], 'belum didokumentasikan'); assert.deepEqual([...said].filter((x) => !real.has(x)), [], 'didokumentasikan tetapi tidak ada')
})
test('isian wajib di OpenAPI sama dengan yang ditolak server, dan bentuk galatnya tetap', async () => {
  const A = await w.issuer('kontrak'), { data: k } = await A.give('admin@kontrak.id'), who: Record<string, ReturnType<typeof w.client>> = { tamu: w.client(), akun: A.c, penerbit: A.c, pengelola: A.boss }
  for (const { m, p, op } of ops.filter((o) => o.op.requestBody)) {
    await w.db.q('delete from rate_limits'); const url = p.replace('/api', '').replace('{org}', A.org).replace('{id}', p.includes('/admin/') ? A.org : p.includes('/members/') ? A.template.id : k.id)
    const r = await who[op['x-untuk']].raw(m, url, {}, { 'idempotency-key': 'kontrak-api-0000000000' }), want = op.requestBody.content['application/json'].schema.required.toSorted()
    assert.equal(r.status, 422, `${m} ${p}: ${JSON.stringify(r.data)}`); assert.equal(r.data.error.code, 'isian_salah'); assert.match(r.data.id, /^[0-9a-f-]{36}$/)
    assert.deepEqual(Object.keys(r.data.error.fields).map((x) => x.split('.')[0]).sort(), want, `${m} ${p}`)
  }
})
test('semua alamat selain yang untuk tamu menolak orang yang belum masuk', async () => {
  const id = '00000000-0000-4000-8000-000000000000'
  for (const { m, p, op } of ops.filter((o) => o.p.startsWith('/api') && o.op['x-untuk'] !== 'tamu' && o.p !== '/api/auth/logout')) { await w.db.q('delete from rate_limits'); const r = await w.client().raw(m, p.replace('/api', '').replace(/\{\w+\}/g, id), m === 'GET' ? undefined : {}, { 'idempotency-key': 'kontrak-api-0000000000' }); assert.equal(r.status, 401, `${m} ${p} ${op['x-untuk']}: ${r.status}`) }
})
