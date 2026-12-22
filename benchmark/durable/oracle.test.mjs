import test from 'node:test'
import assert from 'node:assert/strict'
import { classify } from './oracle.mjs'

const paid = { payments: [['cart-19', 500]], orders: [], stock: [10] }
const done = { ...paid, orders: [['cart-19', 2]], stock: [8] }
const lost = { id: 3, calls: ['quote', 'quote', 'charge'], events: [[3, 3]],
  result: 'lost', before: paid, retries: ['ok'], after: done }

test('lost reply requires independent effects and exact injection', () => {
  assert.equal(classify(lost), 'pass')
  for (const events of [[], [[3, 2]], [[2, 3]], [[3, 3], [3, 3]]]) {
    assert.equal(classify({ ...lost, events }), 'invalid')
  }
  assert.equal(classify({ ...lost, result: 'ok' }), 'invalid')
  assert.equal(classify({ ...lost, before: done }), 'initial')
  for (const change of [{ payments: [] }, { payments: [...paid.payments, ...paid.payments] },
    { payments: [['other', 500]] }, { orders: [] }, { stock: [6] }]) {
    assert.equal(classify({ ...lost, after: { ...done, ...change } }), 'recovery')
  }
})
