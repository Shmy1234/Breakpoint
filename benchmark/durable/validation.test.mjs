import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { checkTrial, score } from './score.mjs'

const source = name => new URL(name, import.meta.url)
const { report } = JSON.parse(readFileSync(source('measured.json')))

function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'durable-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('matching replay, statistics and digest cannot turn metadata into a minimal discovery', t => {
  const dir = sandbox(t)
  const changed = structuredClone(report)
  const { blocks, start } = changed.runs[0]
  const block = blocks[1]
  const row = block.rows[0]
  row.after.tag = 'extra'
  row.status = 'recovery'
  block.stats = score(block.rows, [])
  block.followups.push({ replay: structuredClone(row), removal: start, minimal: true })
  const digest = createHash('sha256').update(JSON.stringify(changed)).digest('hex')
  const path = join(dir, 'changed.json')
  writeFileSync(path, JSON.stringify({ report: changed, digest }))
  const result = spawnSync(process.execPath, [fileURLToPath(source('cli.mjs')), 'check', path],
    { encoding: 'utf8' })
  assert.equal(result.status, 1, result.stdout)
  assert.match(result.stderr, /tag/)
})

test('malformed evidence is rejected even when labelled invalid', () => {
  const row = report.runs[0].blocks[0].rows[3]
  for (const key of Object.keys(row)) {
    const bad = { ...row, status: 'invalid' }
    delete bad[key]
    assert.throws(() => checkTrial(bad, 3), key)
  }
  for (const patch of [
    { extra: true }, { result: null }, { result: 'maybe' }, { retries: [] }, { retries: [1] },
    { retries: ['maybe'] }, { retries: ['ok', 'ok'] }, { calls: 'charge' }, { calls: [1] },
    { calls: ['fake'] }, { events: [3] }, { events: [['3', 3]] }, { events: [[3, 3, 3]] },
    { before: { ...row.before, tag: true } }, { after: { ...row.after, stock: [1.5] } }
  ]) assert.throws(() => checkTrial({ ...row, result: 'unexpected', ...patch, status: 'invalid' }, 3), JSON.stringify(patch))
  for (const patch of [{ result: 'unexpected' }, { retries: ['lost'] }, { calls: ['quote'] }, { events: [] }]) {
    checkTrial({ ...row, ...patch, status: 'invalid' }, 3)
  }
})

for (const phase of ['submission', 'retry', 'lost reply']) {
  test('worker death after listen aborts ' + phase, t => {
    const cwd = sandbox(t)
    const temp = join(cwd, 'temp')
    mkdirSync(temp)
    mkdirSync(join(cwd, 'artifacts'))
    for (const name of ['cli', 'trial', 'score', 'oracle']) {
      copyFileSync(source(name + '.mjs'), join(cwd, name + '.mjs'))
    }
    const worker = readFileSync(source('worker.mjs'), 'utf8')
    const crash = `
      import { existsSync } from 'node:fs'
      const restart = existsSync(process.argv[2])
    `
    writeFileSync(join(cwd, 'worker.mjs'), crash + (phase === 'lost reply'
      ? worker.replace('return res.destroy()', 'process.exit(2)')
      : worker) + `
      server.prependListener('request', () => {
        if (restart === ${phase === 'retry'} && ${phase !== 'lost reply'}) process.exit(0)
      })
    `)
    const args = phase === 'lost reply' ? ['replay', 'diagnostic', '3'] : ['run']
    const result = spawnSync(process.execPath, ['cli.mjs', ...args], {
      cwd, encoding: 'utf8', timeout: 60000, env: { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp }
    })
    assert.equal(result.status, 1, result.stderr)
    assert.equal(result.stdout, '')
    assert.deepEqual(readdirSync(join(cwd, 'artifacts')), [])
    assert.deepEqual(readdirSync(temp).filter(name => name.startsWith('checkout-')), [])
    assert.match(result.stderr, /worker exited/)
  })
}
