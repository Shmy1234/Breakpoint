import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const service = process.argv[2]
if (!['currencyservice', 'paymentservice'].includes(service)) throw Error('unknown service')
const load = createRequire(resolve('.git/boutique/src', service, 'server.js'))
const grpc = load('@grpc/grpc-js')
const bind = grpc.Server.prototype.bindAsync
grpc.Server.prototype.bindAsync = function (_, credentials, ready) {
  return bind.call(this, '127.0.0.1:0', credentials, (error, port) => {
    if (error) throw error
    ready(null, port)
    process.send(port)
  })
}
process.on('disconnect', () => process.exit(0))
load(service === 'currencyservice' ? './server' : './index')
