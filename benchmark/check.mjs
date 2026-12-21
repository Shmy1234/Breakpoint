import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.equal(report.revision, 'cd1cb59f6fce3e2ccf08be7cea743e3784932d73')
assert.deepEqual(report.methods, ['GetSupportedCurrencies', 'Convert', 'Charge'])
assert.deepEqual(report.counts, [1, 2, 1])
const shuffles = [
  '540312', '052341', '140523', '415203', '540312',
  '234501', '302514', '431025', '312540', '154302'
]
const policies = ['ranked', 'random', 'exhaustive']
const totals = Object.fromEntries(policies.map(name =>
  [name, { controls: 0, censored: 0, ms: 0, followups: 0 }]))

function elapsed(ms) {
  assert.ok(Number.isSafeInteger(ms) && ms >= 0, 'invalid elapsed milliseconds')
}

function outcome(result, id) {
  elapsed(result.ms)
  const expected = id === undefined ? 'healthy' : id % 2 ? 'timeout' : 'unavailable'
  assert.ok(['invalid', 'violation', expected].includes(result.status))
  if ('id' in result) assert.equal(result.id, id)
}

function lowerBound(attempts) {
  return attempts.reduce((total, a) => total + Math.max(0, a.ms - 0.5), 0)
}

function timing({ first, attempts, ms }, events) {
  elapsed(ms)
  assert.ok(ms >= Math.round(lowerBound(attempts)))
  if (!events.length) return assert.equal(first, null)
  elapsed(first.ms)
  assert.equal(first.attempt, attempts.indexOf(events[0]) + 1)
  assert.ok(first.ms >= Math.round(lowerBound(attempts.slice(0, first.attempt))))
  assert.ok(ms - first.ms >= Math.floor(lowerBound(attempts.slice(first.attempt))))
}

function check(block, ids) {
  assert.equal(block.controls, 2)
  assert.deepEqual(block.attempts.map(a => a.id), ids)
  const stats = totals[block.policy]
  for (const attempt of block.attempts) {
    outcome(attempt, attempt.id)
    stats[attempt.status] = (stats[attempt.status] ?? 0) + 1
  }
  const events = block.attempts.filter(a => a.status === 'violation')
  timing(block, events)
  assert.ok(Array.isArray(block.followups))
  assert.equal(block.followups.length, events.length)
  for (const [index, { id, replay, remove }] of block.followups.entries()) {
    assert.equal(id, events[index].id)
    outcome(replay, id)
    outcome(remove)
  }
  stats.controls += block.controls
  stats.ms += block.ms
  stats.censored += Number(block.first === null)
  stats.followups += events.length
}

assert.ok(Array.isArray(report.blocks))
assert.equal(report.blocks.length, 30)
const count = id => report.counts[Math.floor(id / 2)]
for (const [index, vector] of shuffles.entries()) {
  const random = Array.from(vector, Number)
  const ranked = [...random].sort((a, b) => count(b) - count(a))
  const plan = { random, ranked, exhaustive: [0, 1, 2, 3, 4, 5] }
  for (let offset = 0; offset < 3; offset++) {
    const block = report.blocks[index * 3 + offset]
    assert.equal(block.seed, index + 1)
    assert.equal(block.policy, policies[(index + offset) % 3])
    check(block, plan[block.policy])
  }
}
for (const policy of policies) console.log(policy, totals[policy])
