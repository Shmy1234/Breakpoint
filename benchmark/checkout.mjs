import assert from 'node:assert/strict'

const card = {
  credit_card_number: '4111111111111111', credit_card_cvv: 123,
  credit_card_expiration_month: 12, credit_card_expiration_year: 2099
}

async function checkout(rpc, fixture) {
  const currencies = await rpc('GetSupportedCurrencies', {})
  assert.ok(currencies.currency_codes.includes('EUR'), 'missing EUR')
  let total = 0
  for (const units of [2, 3]) {
    const from = { currency_code: 'EUR', units: String(units), nanos: 0 }
    const price = await rpc('Convert', { from, to_code: 'EUR' })
    assert.deepEqual(price, from, 'identity quote changed')
    total += Number(price.units)
  }
  assert.equal(total, 5, 'order total changed')
  const amount = { units: total, currency_code: 'EUR', nanos: 0 }
  const receipt = await rpc('Charge', { amount, credit_card: card })
  assert.ok(receipt.transaction_id?.trim(), 'missing transaction ID')
  fixture.receipts.push(receipt.transaction_id)
  fixture.orders.push(total)
  fixture.stock -= 2
}

export async function trial(connect, target, delay) {
  const state = { target, delay, calls: [] }
  const fixture = { stock: 2, orders: [], receipts: [] }
  let current
  let selected
  try {
    const rpc = connect(state)
    await checkout(async (method, body) => {
      current = { method }
      if (method === target && !selected) {
        selected = current
        selected.fault = delay ? 'timeout' : 'unavailable'
      }
      return rpc(method, body, current)
    }, fixture)
    assert.deepEqual(fixture.orders, [5])
    assert.equal(fixture.stock, 0)
    assert.equal(fixture.receipts.length, 1)
    return { status: target ? 'invalid' : 'healthy', calls: state.calls }
  } catch (error) {
    const invalid = { status: 'invalid', reason: error.message }
    if (target && (!selected || selected.injected !== selected.fault)) return invalid
    if (error instanceof assert.AssertionError) return { status: 'violation', reason: error.message }
    if (fixture.orders.length || fixture.stock !== 2) return { status: 'violation', reason: 'partial commit' }
    if (selected !== current || !selected) return invalid
    if (delay && error.code === 4) return { status: 'timeout' }
    if (!delay && error.code === 14 && error.details === 'injected') return { status: 'unavailable' }
    return invalid
  }
}
