import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
      const connect = () => (method, body, invocation) => {
        if (hit) invocation.injected = delay ? 'timeout' : 'unavailable'
        throw Object.assign(Error('interrupted'), { code: delay ? 4 : 14, details: 'injected' })
      }
      const outcome = await trial(connect, 'GetSupportedCurrencies', delay)
      assert.equal(outcome.status, hit ? (delay ? 'timeout' : 'unavailable') : 'invalid')
    }
  }
})

const published = JSON.parse(readFileSync(new URL('measured.json', import.meta.url)))

function check(t, mutate, valid = false) {
  const dir = mkdtempSync(join(tmpdir(), 'evidence-'))
  const path = join(dir, 'report.json')
  t.after(() => {
    unlinkSync(path)
    rmdirSync(dir)
  })
  const report = structuredClone(published)
  mutate(report.blocks, report.blocks[0])
  writeFileSync(path, JSON.stringify(report))
  const result = spawnSync(process.execPath, ['benchmark/check.mjs', path], { encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, valid ? 0 : 1, result.stderr)
}

function discovery(block) {
  const [first, event] = block.attempts
  event.status = 'violation'
  event.reason = 'identity quote changed'
  block.first = { attempt: 2, ms: first.ms + event.ms }
  block.followups = [{
    id: event.id,
    replay: { status: 'violation', reason: event.reason, ms: 2 },
    remove: { status: 'healthy', calls: ['GetSupportedCurrencies', 'Convert', 'Convert', 'Charge'], ms: 8 }
  }]
}

const corruptions = {
  tooShort: (_, b) => { b.ms = 0 },
  negative: (_, b) => { b.attempts[0].ms = -1 },
  missing: (_, b) => { delete b.ms },
  uncensored: (_, b) => { b.first = { attempt: 0, ms: 0 } },
  reversed: blocks => blocks.reverse(),
  copied: blocks => {
    for (const block of blocks.slice(3, 6)) {
      block.attempts = blocks.find(b => b.policy === block.policy).attempts
    }
  },
  fabricated: (_, b) => { discovery(b); b.followups[0] = null },
  early: (_, b) => { discovery(b); b.first.ms = 1 },
  late: (_, b) => { discovery(b); b.first.ms = b.ms },
  censored: (_, b) => { discovery(b); b.first = null },
  wrongId: (_, b) => { discovery(b); b.followups[0].id = 5 },
  wrongReplay: (_, b) => { discovery(b); b.followups[0].replay.status = 'timeout' },
  wrongRemoval: (_, b) => { discovery(b); b.followups[0].remove.status = 'unavailable' },
  missingReplay: (_, b) => { discovery(b); delete b.followups[0].replay },
  fractional: (_, b) => { discovery(b); b.followups[0].remove.ms = 0.5 }
}
for (const [name, mutate] of Object.entries(corruptions)) {
  test('checker rejects ' + name, t => check(t, mutate))
}

test('checker accepts published, invalid and discovered outcomes with rounding and overhead', t => {
  check(t, () => {}, true)
  check(t, (_, b) => {
    b.attempts[0].status = 'invalid'
    b.attempts[0].reason = 'transport'
    discovery(b)
    b.first.ms--
    b.ms += 20
  }, true)
})

test('missing EUR before Charge injection is invalid', async () => {
  const connect = () => () => ({ currency_codes: [] })
  assert.equal((await trial(connect, 'Charge', false)).status, 'invalid')
})

for (const target of ['GetSupportedCurrencies', 'Convert']) {
  test('later Convert deadline after delayed ' + target + ' is invalid', async () => {
    let delayed = false
    const connect = () => (method, body, invocation) => {
      if (delayed) throw Object.assign(Error('deadline'), { code: 4 })
      if (method === target) {
        delayed = true
        invocation.injected = 'timeout'
      }
      return healthy(method, body)
    }
    assert.equal((await trial(connect, target, true)).status, 'invalid')
  })
}

test('confirmed delayed response allows assertion but unrelated transport remains invalid', async () => {
  for (const transport of [false, true]) {
    const connect = () => (method, body, invocation) => {
      if (method !== 'Convert') return healthy(method, body)
      invocation.injected = 'timeout'
      if (transport) throw Object.assign(Error('transport'), { code: 14 })
      return {}
    }
    assert.equal((await trial(connect, 'Convert', true)).status, transport ? 'invalid' : 'violation')
  }
})

test('only the first Convert can receive the fault even when it succeeds', async () => {
  const attempted = []
  const connect = () => (method, body, invocation) => {
    attempted.push(invocation.fault)
    if (invocation.fault) invocation.injected = invocation.fault
    return healthy(method, body)
  }
  assert.equal((await trial(connect, 'Convert', true)).status, 'invalid')
  assert.deepEqual(attempted, [undefined, 'timeout', undefined, undefined])
})
