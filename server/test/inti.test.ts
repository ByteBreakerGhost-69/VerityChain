import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hashPassword, checkPassword, proofCode, seal, sha256, unseal } from '../src/crypto.ts'
import { newKey } from '../src/log.ts'
import { checkProof, leafHash, proofOf, rootOf, Tree } from '../src/merkle.ts'
import { serialize, signSdJwt, verifySdJwt } from '../src/sdjwt.ts'

test('enkripsi: terikat ke baris dan menolak perubahan', () => {
  const a = seal('rahasia', 'baris:1')
  assert.equal(unseal(a, 'baris:1'), 'rahasia')
  assert.throws(() => unseal(a, 'baris:2'))
  for (const i of [6, 20, a.length - 1]) { const b = Buffer.from(a); b[i] ^= 1; assert.throws(() => unseal(b, 'baris:1')) }
  assert.notDeepEqual(seal('rahasia', 'baris:1'), a)
})
test('kata sandi', async () => { const h = await hashPassword('satu'); assert.ok(await checkPassword('satu', h)); assert.ok(!(await checkPassword('dua', h))); assert.ok(!(await checkPassword('satu', undefined))) })
test('kode bukti unik dan terbaca', () => { const s = new Set(Array.from({ length: 5000 }, proofCode)); assert.equal(s.size, 5000); for (const c of s) assert.match(c, /^PR(-[A-HJKMNP-Z2-9]{4}){3}$/) })

test('Merkle: vektor RFC 6962 dan semua bukti inklusi 1..33', () => {
  // Vektor uji resmi Certificate Transparency
  const v = ['', '00', '10', '2021', '3031', '40414243', '5051525354555657', '606162636465666768696a6b6c6d6e6f'].map((h) => Buffer.from(h, 'hex'))
  assert.equal(rootOf([]).toString('hex'), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  assert.equal(leafHash(v[0]).toString('hex'), '6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d')
  assert.equal(rootOf(v).toString('hex'), '5dc9da79a70659a9ad559cb701ded9a2ab9d823aad2f4960cfe370eff4604328')
  for (let n = 1; n <= 33; n++) {
    const l = Array.from({ length: n }, (_, i) => sha256('d' + i)), root = rootOf(l)
    for (let i = 0; i < n; i++) {
      const p = proofOf(l, i)
      assert.ok(checkProof(l[i], i, n, p, root))
      assert.ok(!checkProof(sha256('palsu'), i, n, p, root))
      if (n > 1) { assert.ok(!checkProof(l[i], (i + 1) % n, n, p, root)); assert.ok(!checkProof(l[i], i, n, p.slice(1), root)) }
    }
  }
})
test('SD-JWT: membuka sebagian, menolak pemalsuan', async () => {
  const k = await newKey(), other = await newKey()
  const { jwt, disclosures } = await signSdJwt([['nama', 'Nara'], ['skor', '88']], { iss: 'x' }, { kid: 'k', jwk: k.privateJwk })
  assert.ok(!Buffer.from(jwt.split('.')[1], 'base64url').toString().includes('Nara'))
  assert.deepEqual((await verifySdJwt(serialize(jwt, [disclosures[1]]), k.publicJwk)).claims, { skor: '88' })
  const fake = Buffer.from(JSON.stringify(['garam', 'skor', '100'])).toString('base64url')
  await assert.rejects(verifySdJwt(`${jwt}~${fake}~`, k.publicJwk))
  await assert.rejects(verifySdJwt(`${jwt}~${disclosures[0].raw}~${disclosures[0].raw}~`, k.publicJwk))
  await assert.rejects(verifySdJwt(serialize(jwt, disclosures), other.publicJwk))
  const none = Buffer.from('{"alg":"none","typ":"dc+sd-jwt"}').toString('base64url') + '.' + jwt.split('.')[1] + '.'
  await assert.rejects(verifySdJwt(none + '~', k.publicJwk))
})
test('Pohon bertahap sama dengan definisi rekursif untuk setiap ukuran dan posisi', () => {
  const l = Array.from({ length: 70 }, (_, i) => sha256('x' + i)), t = new Tree()
  for (const d of l) t.add(d)
  for (let n = 1; n <= 70; n++) { assert.deepEqual(Buffer.from(t.root(n)), rootOf(l, 0, n)); for (let i = 0; i < n; i += 1 + (n >> 4)) assert.deepEqual(t.proof(i, n).map((x) => Buffer.from(x)), proofOf(l.slice(0, n), i)) }
})
