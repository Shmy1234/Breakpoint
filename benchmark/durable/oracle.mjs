import assert from 'node:assert/strict'
import { isDeepStrictEqual as equal } from 'node:util'

export const sequence = ['quote', 'quote', 'charge', 'fulfill']
const empty = { payments: [], orders: [], stock: [10] }
const paid = { ...empty, payments: [['cart-19', 500]] }
const complete = { ...paid, orders: [['cart-19', 2]], stock: [8] }

const outcomes = ['ok', 'lost', 'rejected', 'unexpected']
const fields = ['id', 'calls', 'events', 'result', 'before', 'retries', 'after']

function exact(record, keys) {
  assert.equal(Object.getPrototypeOf(record), Object.prototype)
  assert.deepEqual(Object.keys(record).sort(), [...keys].sort())
}

function list(values, valid) {
  assert.ok(Array.isArray(values))
  for (const value of values) assert.ok(valid(value))
}

function effects(state) {
  exact(state, ['payments', 'orders', 'stock'])
  for (const rows of [state.payments, state.orders]) {
    list(rows, pair => Array.isArray(pair) && pair.length === 2 &&
      typeof pair[0] === 'string' && Number.isSafeInteger(pair[1]))
  }
  list(state.stock, Number.isSafeInteger)
}

export function observationOf(row) {
  exact(row, [...fields, 'status', 'us'])
  const { status, us, ...observation } = row
  return observation
}

export function classify(observation, race = false) {
  exact(observation, fields)
  const { id, calls, result, events, retries, before, after } = observation
  assert.ok(id === null || (Number.isSafeInteger(id) && id >= 0 && id < 6))
  list(calls, call => sequence.includes(call))
  assert.ok(outcomes.includes(result))
  list(events, event => Array.isArray(event) && event.length === 2 &&
    Number.isSafeInteger(event[0]) && Number.isSafeInteger(event[1]))
  list(retries, outcome => outcomes.includes(outcome))
  assert.equal(retries.length, race ? 3 : 1)
  effects(before)
  effects(after)
  const healthy = id === null
  const position = healthy ? 4 : [1, 3, 4][Math.floor(id / 2)]
  const expected = healthy ? 'ok' : id % 2 ? 'lost' : 'rejected'
  if (result !== expected || !equal(calls, sequence.slice(0, position)) ||
      !equal(events, healthy ? [] : [[id, position]]) ||
      !equal(retries, race ? ['ok', 'ok', 'ok'] : ['ok'])) return 'invalid'
  const initial = healthy || id === 5 ? complete : id >= 3 ? paid : empty
  if (!equal(before, initial)) return 'initial'
  return equal(after, complete) ? 'pass' : 'recovery'
}
