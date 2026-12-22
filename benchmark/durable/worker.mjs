import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'

const [, , path, mode, fault, race] = process.argv
const db = new DatabaseSync(path)
db.exec(`
  PRAGMA synchronous = FULL;
  CREATE TABLE IF NOT EXISTS payments (request TEXT, cents INTEGER);
  CREATE TABLE IF NOT EXISTS orders (request TEXT PRIMARY KEY, units INTEGER);
  CREATE TABLE IF NOT EXISTS inventory (sku INTEGER PRIMARY KEY, stock INTEGER);
  INSERT OR IGNORE INTO inventory VALUES (1, 10);
  CREATE TABLE IF NOT EXISTS injections (fault INTEGER, invocation INTEGER);
`)
if (mode === 'protected') db.exec('CREATE UNIQUE INDEX IF NOT EXISTS once_paid ON payments(request)')

function execute(method, key, value) {
  if (method === 'quote') return [200, 300][value]
  if (method === 'charge') {
    if (!db.prepare('SELECT 1 FROM orders WHERE request=?').get(key)) {
      db.prepare('INSERT OR IGNORE INTO payments VALUES (?, ?)').run(key, value)
    }
  } else {
    db.exec('BEGIN IMMEDIATE')
    const order = db.prepare('INSERT OR IGNORE INTO orders VALUES (?, 2)').run(key)
    if (order.changes) db.exec('UPDATE inventory SET stock=stock-2 WHERE sku=1')
    db.exec('COMMIT')
  }
  return 1
}

let invocation = 0
let waiting
let joined = false
function respond(req, res) {
  const [, method, key, value] = req.url.split('/')
  if (req.method !== 'POST' || key !== 'cart-19' || !['quote', 'charge', 'fulfill'].includes(method)) {
    return res.writeHead(400).end()
  }
  const index = ++invocation
  const base = { quote: 0, charge: 2, fulfill: 4 }[method]
  const inject = Math.floor(Number(fault) / 2) === base / 2 && (base !== 0 || index === 1)
  const record = () => db.prepare('INSERT INTO injections VALUES (?, ?)').run(Number(fault), index)
  if (inject && Number(fault) === base) {
    record()
    return res.writeHead(503).end()
  }
  const finish = () => {
    const result = execute(method, key, Number(value))
    if (inject) {
      record()
      return res.destroy()
    }
    res.end(String(result))
  }
  if (race === 'true' && method === 'charge' && !joined) {
    if (!waiting) {
      waiting = finish
      return
    }
    joined = true
    waiting()
  }
  finish()
}

const server = createServer(respond)
server.listen(0, '127.0.0.1', () => process.send(server.address().port))
process.on('disconnect', () => process.exit(0))
process.once('message', command => {
  if (command === 'stop') process.send('stopped', () => process.exit(0))
})
