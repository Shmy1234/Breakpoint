import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'))
assert.equal(report.revision, 'cd1cb59f6fce3e2ccf08be7cea743e3784932d73')
assert.deepEqual(report.methods, ['GetSupportedCurrencies', 'Convert', 'Charge'])
assert.deepEqual(report.counts, [1, 2, 1])
assert.equal(report.blocks.length, 30)
const policies = ['exhaustive', 'random', 'ranked']
for (let seed = 1; seed <= 10; seed++) {
  const paired = report.blocks.filter(block => block.seed === seed)
  assert.deepEqual(paired.map(block => block.policy).sort(), policies)
  const ids = policy => paired.find(block => block.policy === policy).attempts.map(a => a.id)
  const systematic = [0, 1, 2, 3, 4, 5]
  assert.deepEqual(ids('exhaustive'), systematic)
  assert.deepEqual(ids('random').sort(), systematic)
  const count = id => report.counts[Math.floor(id / 2)]
  assert.deepEqual(ids('ranked'), ids('random').sort((a, b) => count(b) - count(a)))
}
for (const policy of policies) {
  const blocks = report.blocks.filter(block => block.policy === policy)
  const totals = { controls: 0, censored: 0, ms: 0, followups: 0 }
  for (const block of blocks) {
    assert.equal(block.controls, 2)
    totals.controls += block.controls
    totals.ms += block.ms
    totals.censored += Number(block.first === null)
    totals.followups += block.followups.length
    const events = block.attempts.filter(a => a.status === 'violation')
    assert.equal(events.length, block.followups.length)
    assert.equal(block.first?.attempt ?? 0, block.attempts.indexOf(events[0]) + 1)
    for (const { status, id } of block.attempts) {
      assert.ok(['invalid', 'violation', id % 2 ? 'timeout' : 'unavailable'].includes(status))
      totals[status] = (totals[status] ?? 0) + 1
    }
  }
  console.log(policy, totals)
}
