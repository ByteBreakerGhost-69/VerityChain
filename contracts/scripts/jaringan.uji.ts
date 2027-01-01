import assert from 'node:assert/strict'
import { test } from 'node:test'
import { periksaJaringan } from './jaringan.ts'

test('jaringan utama ditolak kecuali diminta dengan sengaja', () => {
  for (const id of [31337, 84532, 11155111]) periksaJaringan(id, undefined)
  for (const id of [1, 10, 137, 8453, 42161]) { assert.throws(() => periksaJaringan(id, undefined), /uang sungguhan/); assert.throws(() => periksaJaringan(id, '1' + id)); periksaJaringan(id, String(id)) }
})
