import { fork } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { classify } from './oracle.mjs'

function observe(path) {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const rows = sql => db.prepare(sql).all().map(row => Object.values(row))
    const payments = rows('SELECT request, cents FROM payments ORDER BY rowid')
    const orders = rows('SELECT request, units FROM orders ORDER BY request')
    const stock = rows('SELECT stock FROM inventory ORDER BY sku').flat()
    return { effects: { payments, orders, stock }, events: rows('SELECT * FROM injections') }
  } finally {
    db.close()
  }
}

function post(port, method, value) {
  return new Promise((resolve, reject) => {
    const path = '/' + method + '/cart-19/' + value
    const req = request({ host: '127.0.0.1', port, path, method: 'POST', agent: false }, res => {
      let body = ''
      res.on('data', data => { body += data })
      res.on('error', reject)
      res.on('end', () => {
        if (res.statusCode === 503) reject(new Error('rejected'))
        else if (res.statusCode !== 200) reject(new Error('unexpected'))
        else resolve(Number(body))
      })
    })
    req.on('error', reject)
    req.setTimeout(10000, () => req.destroy(new Error('timeout')))
    req.end()
  })
}

async function submit(port, calls = []) {
  const call = (method, value) => {
    calls.push(method)
    return post(port, method, value)
  }
  try {
    const total = await call('quote', 0) + await call('quote', 1)
    if (total !== 500 || await call('charge', total) !== 1 || await call('fulfill', 2) !== 1) return 'unexpected'
    return 'ok'
  } catch (error) {
    if (error.code === 'ECONNRESET') return 'lost'
    return error.message === 'rejected' ? 'rejected' : 'unexpected'
  }
}

async function session(path, mode, id, race, run) {
  const worker = fork(new URL('./worker.mjs', import.meta.url), [path, mode, String(id ?? -1), String(race)],
    { execArgv: [] })
  const exit = once(worker, 'exit')
  try {
    const [port] = await Promise.race([once(worker, 'message', { signal: AbortSignal.timeout(30000) }),
      exit.then(() => { throw new Error('worker exited before listening') })])
    return await run(port)
  } finally {
    worker.kill()
    await exit
  }
}

export async function trial(mode, id, race = false) {
  const start = process.hrtime.bigint()
  const dir = mkdtempSync(join(tmpdir(), 'checkout-'))
  const path = join(dir, 'local.db')
  const calls = []
  let row
  try {
    const result = await session(path, mode, id, false, port => submit(port, calls))
    const { effects: before, events } = observe(path)
    const retries = await session(path, mode, null, race, async port => {
      const pair = race ? await Promise.all([submit(port), submit(port)]) : []
      return [...pair, await submit(port)]
    })
    const { effects: after } = observe(path)
    row = { id, calls, events, result, before, retries, after }
  } finally {
    rmSync(dir, { recursive: true, maxRetries: 3 })
  }
  return { ...row, status: classify(row, race), us: Number((process.hrtime.bigint() - start) / 1000n) }
}
