/** Hanya untuk uji cadangan: isi database uji dengan beberapa kredensial contoh. */
if (!/\/vc_uji_\w+$/.test(process.env.DATABASE_URL ?? '')) throw new Error('Hanya untuk database vc_uji_')
process.env.NODE_TEST_CONTEXT = 'isi'
const { world } = await import('../test/bantu.ts')
const w = await world(), A = await w.issuer('cadangan')
for (let i = 0; i < 9; i++) await A.give('nara@cadangan.id')
await w.seal(); await w.signUp('nara@cadangan.id', 'Nara Wibisana'); await w.db.close()
