import { isDeepStrictEqual as equal } from 'node:util'

export const sequence = ['quote', 'quote', 'charge', 'fulfill']
const empty = { payments: [], orders: [], stock: [10] }
const paid = { ...empty, payments: [['cart-19', 500]] }
const complete = { ...paid, orders: [['cart-19', 2]], stock: [8] }

export function classify({ id, calls, result, events, retries, before, after }, race = false) {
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
