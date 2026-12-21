import assert from 'node:assert/strict'
import test from 'node:test'
import { trial } from './checkout.mjs'
import { evaluate } from './evaluate.mjs'

const healthy = (method, body) => ({
  GetSupportedCurrencies: { currency_codes: ['EUR'] },
  Convert: body.from,
  Charge: { transaction_id: 'test' }
})[method]

test('healthy controls and independent assertions', async () => {
  assert.equal((await trial(() => healthy)).status, 'healthy')
  for (const method of ['Convert', 'Charge']) {
    const bad = () => (name, body) => name === method ? {} : healthy(name, body)
    assert.equal((await trial(bad)).status, 'violation')
  }
  assert.equal((await trial(() => healthy, 'Charge', false)).status, 'invalid')
  const failed = () => () => { throw Error('transport') }
  assert.equal((await trial(failed)).status, 'invalid')
})

test('first event, censoring, replay and removal costs', async () => {
  let tick = 0
  const now = () => ++tick
  const run = id => ({ status: id === 1 ? 'violation' : id === undefined ? 'healthy' : 'invalid' })
  const found = await evaluate([0, 1, 2], run, now)
  assert.equal(found.first.attempt, 2)
  assert.equal(found.followups.length, 1)
  assert.equal(found.followups[0].replay.status, 'violation')
  assert.equal(found.followups[0].remove.status, 'healthy')
  const censored = await evaluate([0, 2], run, now)
  assert.equal(censored.first, null)
  assert.equal(censored.attempts.length, 2)
  assert.deepEqual(censored.followups, [])
})

test('only confirmed injections count as expected interruptions', async () => {
  for (const delay of [true, false]) {
    for (const hit of [true, false]) {
      const connect = state => () => {
        Object.assign(state, { hit, delayed: hit && delay })
        throw Object.assign(Error('interrupted'), { code: delay ? 4 : 14, details: 'injected' })
      }
      const outcome = await trial(connect, 'GetSupportedCurrencies', delay)
      assert.equal(outcome.status, hit ? (delay ? 'timeout' : 'unavailable') : 'invalid')
    }
  }
})
