import { fork } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const root = resolve('.git/boutique/src/paymentservice')
const load = createRequire(root + '/server.js')
const grpc = load('@grpc/grpc-js')
const schema = load('@grpc/proto-loader').loadSync(root + '/proto/demo.proto',
  { keepCase: true, longs: String, defaults: true })
const shop = grpc.loadPackageDefinition(schema).hipstershop
const address = port => '127.0.0.1:' + port

function start(service, cleanup) {
  const child = fork(new URL('./service.mjs', import.meta.url), [service], {
    execArgv: [],
    env: { DISABLE_PROFILER: '1', ENABLE_TRACING: '0', PORT: '0', NO_PROXY: '*' },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  })
  cleanup.push(() => child.kill())
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('startup timeout')), 30000).unref()
    child.once('error', reject)
    child.once('exit', code => reject(Error(service + ' exited ' + code)))
    child.once('message', port => {
      clearTimeout(timer)
      resolve(address(port))
    })
  })
}

function client(Type, target, cleanup) {
  const rpc = new Type(target, grpc.credentials.createInsecure(),
    { 'grpc.enable_http_proxy': 0, 'grpc.enable_retries': 0 })
  cleanup.push(() => rpc.close())
  return rpc
}

function forward(pending, route, call, reply) {
  const { method, backend } = route
  const key = call.metadata.get('invocation')[0]
  const entry = pending.get(key)
  if (!entry || entry.invocation.method !== method) return reply({ code: grpc.status.CANCELLED })
  pending.delete(key)
  const { state, invocation } = entry
  state.calls.push(method)
  if (invocation.fault === 'unavailable') {
    invocation.injected = 'unavailable'
    return reply({ code: grpc.status.UNAVAILABLE, details: 'injected' })
  }
  backend[method](call.request, { deadline: Date.now() + 1000 }, (error, data) => {
    if (error || invocation.fault !== 'timeout') return reply(error, data)
    invocation.injected = 'timeout'
    const timer = setTimeout(() => reply(null, data), 250)
    call.once('cancelled', () => clearTimeout(timer))
  })
}

export async function startProxy(cleanup) {
  const server = new grpc.Server()
  cleanup.push(() => server.forceShutdown())
  const pending = new Map()
  let sequence = 0
  const routes = [
    ['currencyservice', shop.CurrencyService, ['GetSupportedCurrencies', 'Convert']],
    ['paymentservice', shop.PaymentService, ['Charge']]
  ]
  for (const [name, Type, methods] of routes) {
    const backend = client(Type, await start(name, cleanup), cleanup)
    const handlers = {}
    for (const method of methods) {
      handlers[method] = (call, reply) => forward(pending, { method, backend }, call, reply)
    }
    server.addService(Type.service, handlers)
  }
  const port = await new Promise((resolve, reject) =>
    server.bindAsync(address(0), grpc.ServerCredentials.createInsecure(),
      (error, port) => error ? reject(error) : resolve(port)))
  const clients = {}
  for (const [, Type, methods] of routes) {
    const rpc = client(Type, address(port), cleanup)
    for (const method of methods) clients[method] = rpc[method].bind(rpc)
  }
  return state => (method, body, invocation) => {
    const key = String(++sequence)
    const metadata = new grpc.Metadata()
    metadata.set('invocation', key)
    pending.set(key, { state, invocation })
    return new Promise((resolve, reject) =>
      clients[method](body, metadata, { deadline: Date.now() + 150 },
        (error, data) => error ? reject(error) : resolve(data)))
      .finally(() => pending.delete(key))
  }
}
