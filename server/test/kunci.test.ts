import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

test('database tertanam: satu proses saja, lepas saat dimatikan paksa', async () => {
  const DATA_DIR = mkdtempSync(path.join(tmpdir(), 'vc-')), cwd = path.resolve(import.meta.dirname, '..'), port = 20000 + (process.pid % 20000)
  const env = { ...process.env, NODE_TEST_CONTEXT: undefined, DATA_DIR, DATABASE_URL: '', PORT: String(port) } as NodeJS.ProcessEnv
  const cli = () => spawnSync(process.execPath, ['src/cli.ts', 'audit:verify'], { cwd, env, encoding: 'utf8' })
  writeFileSync(path.join(DATA_DIR, 'pg.kunci'), String(process.pid)) // sisa kunci versi lama tidak berpengaruh
  const s = spawn(process.execPath, ['src/main.ts'], { cwd, env, stdio: 'ignore' })
  for (let i = 0; i < 150; i++) { if (await fetch(`http://localhost:${port}/readyz`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 100)) }
  assert.match(cli().stderr, /sedang dipakai/)
  s.kill('SIGKILL'); await new Promise((r) => s.once('exit', r))
  const r = cli(); assert.equal(r.status, 0, r.stderr)
})
