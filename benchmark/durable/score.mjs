import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { classify, sequence } from './oracle.mjs'

const shuffles = ['540312', '052341', '140523', '415203', '540312',
  '234501', '302514', '431025', '312540', '154302']
const all = [0, 1, 2, 3, 4, 5]
export const modes = ['protected', 'diagnostic']
export const violation = row => ['initial', 'recovery'].includes(row.status)

export function plans(calls, live = false) {
  assert.deepEqual(calls, sequence)
  const counts = [...new Set(calls)].map(name => calls.filter(call => call === name).length)
  const blocks = [{ seed: 0, policy: 'full', ids: all }]
  for (const [index, digits] of shuffles.entries()) {
    const seed = index + 1
    const random = Array.from(digits, Number)
    const ranked = [...random].sort((a, b) => counts[b >> 1] - counts[a >> 1])
    const pinned = { random, ranked, exhaustive: all }
    let plan = pinned
    if (live) {
      const bin = resolve('artifacts', process.platform === 'win32' ? 'breakpoint.exe' : 'breakpoint')
      plan = JSON.parse(execFileSync(bin, ['schedule', '-counts', JSON.stringify(counts), '-seed', String(seed)]))
      assert.deepEqual(plan, pinned)
    }
    const order = ['ranked', 'random', 'exhaustive']
    order.push(...order.splice(0, index % 3))
    for (const policy of order) blocks.push({ seed, policy, ids: plan[policy].slice(0, 3) })
  }
  return blocks
}

export function checkTrial(row, id, race = false) {
  assert.equal(row.id, id)
  assert.ok(Number.isSafeInteger(row.us) && row.us > 0)
  for (const state of [row.before, row.after]) {
    for (const table of [state.payments, state.orders]) {
      assert.ok(Array.isArray(table))
      for (const pair of table) {
        assert.ok(Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' && Number.isInteger(pair[1]))
      }
    }
    assert.ok(Array.isArray(state.stock) && state.stock.every(Number.isInteger))
  }
  assert.equal(row.status, classify(row, race))
  if (id === null || race) assert.equal(row.status, 'pass')
}

export function score(rows, reference) {
  const invalid = rows.filter(row => row.status === 'invalid').length
  const found = rows.filter(violation).map(row => row.id)
  const misses = reference.filter(id => !found.includes(id))
  let us = 0
  let first = null
  for (const [i, row] of rows.entries()) {
    us += row.us
    if (!first && violation(row)) first = { attempt: i + 1, us }
  }
  return { invalid, found, misses, first, censored: !first, us }
}

export function check(report) {
  assert.equal(report.version, 1)
  assert.deepEqual(report.runs.map(run => run.mode), modes)
  const schedule = plans(report.runs[0].start.calls)
  for (const { mode, start, blocks, end } of report.runs) {
    checkTrial(start, null)
    checkTrial(end, null)
    assert.equal(blocks.length, schedule.length)
    const reference = blocks[0].rows.filter(violation).map(row => row.id)
    for (const [i, block] of blocks.entries()) {
      const { seed, policy, ids } = schedule[i]
      assert.equal(block.seed, seed)
      assert.equal(block.policy, policy)
      assert.deepEqual(block.rows.map(row => row.id), ids)
      block.rows.forEach((row, j) => checkTrial(row, ids[j]))
      assert.deepEqual(block.stats, score(block.rows, reference))
      const failures = block.rows.filter(violation)
      assert.equal(block.followups.length, failures.length)
      for (const [j, { replay, removal, minimal }] of block.followups.entries()) {
        checkTrial(replay, failures[j].id)
        checkTrial(removal, null)
        assert.equal(minimal, reproduced(failures[j], replay, removal))
      }
    }
  }
  checkTrial(report.race, 3, true)
}

export function reproduced(original, replay, removal) {
  return violation(original) && replay.status === original.status && removal.status === 'pass' &&
    JSON.stringify([original.before, original.after]) === JSON.stringify([replay.before, replay.after])
}
