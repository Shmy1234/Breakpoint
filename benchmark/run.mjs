import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { trial } from './checkout.mjs'
import { evaluate } from './evaluate.mjs'
import { startProxy } from './proxy.mjs'

const revision = 'cd1cb59f6fce3e2ccf08be7cea743e3784932d73'
const git = (...args) => execFileSync('git', ['-C', '.git/boutique', ...args], { encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', 'HEAD'), revision)
assert.equal(git('status', '--porcelain'), '')
const binary = resolve('artifacts', process.platform === 'win32' ? 'breakpoint.exe' : 'breakpoint')

function freeze(counts) {
  return Array.from({ length: 10 }, (_, i) => {
    const seed = i + 1
    const args = ['schedule', '-counts', JSON.stringify(counts), '-seed', String(seed)]
    const plan = JSON.parse(execFileSync(binary, args))
    const policies = ['ranked', 'random', 'exhaustive']
    policies.push(...policies.splice(0, i % 3))
    return policies.map(policy => ({ seed, policy, ids: plan[policy] }))
  }).flat()
}

async function measure(connect) {
  const baseline = await trial(connect)
  assert.equal(baseline.status, 'healthy', JSON.stringify(baseline))
  const methods = [...new Set(baseline.calls)]
  const counts = methods.map(name => baseline.calls.filter(call => call === name).length)
  assert.deepEqual(counts, [1, 2, 1])
  const run = id => trial(connect, methods[Math.floor(id / 2)], id % 2 === 1)
  const blocks = []
  for (const { seed, policy, ids } of freeze(counts)) {
    assert.deepEqual(await trial(connect), baseline)
    const result = await evaluate(ids, run, () => performance.now())
    assert.deepEqual(await trial(connect), baseline)
    blocks.push({ seed, policy, controls: 2, ...result })
  }
  return { revision, node: process.version, methods, counts, blocks }
}

const cleanup = []
try {
  const report = await measure(await startProxy(cleanup))
  writeFileSync('artifacts/boutique.json', JSON.stringify(report).replaceAll('{"seed"', '\n{"seed"') + '\n')
} finally {
  for (const close of cleanup.reverse()) close()
}
