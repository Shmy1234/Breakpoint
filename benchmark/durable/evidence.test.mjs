import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { check, checkTrial, plans, score } from './score.mjs'
import { trial } from './trial.mjs'

test('paired prefixes and full reference use the same first-seen counts', () => {
  const blocks = plans(['quote', 'quote', 'charge', 'fulfill'])
  assert.equal(blocks.length, 31)
  assert.deepEqual(blocks.slice(0, 4).map(b => b.ids), [
    [0, 1, 2, 3, 4, 5], [0, 1, 5], [5, 4, 0], [0, 1, 2]
  ])
})

test('invalid consumes a slot and cannot establish discovery', () => {
  const rows = [{ id: 3, status: 'invalid', us: 1 }, { id: 2, status: 'pass', us: 2 }]
  assert.deepEqual(score(rows, [3]), {
    invalid: 1, found: [], misses: [3], first: null, censored: true, us: 3
  })
})

test('disk survives termination and an overlapping retry pair', async () => {
  const row = await trial('protected', 3, true)
  checkTrial(row, 3, true)
  assert.equal(row.before.payments.length, 1)
  assert.equal(row.before.orders.length, 0)
  assert.equal(row.after.payments.length, 1)
  const duplicate = await trial('diagnostic', 3)
  assert.equal(duplicate.status, 'recovery')
  assert.equal(duplicate.after.payments.length, 2)
})

test('corrupted schedules, injections, effects, timing and follow-ups fail recheck', () => {
  const { report } = JSON.parse(readFileSync(new URL('./measured.json', import.meta.url)))
  check(report)
  for (const corrupt of [
    b => { b[1].seed++ },
    b => { b[1].rows.reverse() },
    b => { b[0].rows[3].events = [] },
    b => { b[0].rows[3].after.payments.pop() },
    b => { b[0].stats.first.us++ },
    b => { b[0].followups.pop() },
    b => { b[0].followups[0].removal.after.stock = [10] },
    b => { b[1].stats.misses = [] },
    b => { b[1].stats.censored = false }
  ]) {
    const changed = structuredClone(report)
    corrupt(changed.runs[1].blocks)
    assert.throws(() => check(changed))
  }
})
