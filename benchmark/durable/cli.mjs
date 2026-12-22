import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { check, checkTrial, modes, plans, reproduced, score, violation } from './score.mjs'
import { trial } from './trial.mjs'

async function control(mode) {
  const row = await trial(mode, null)
  checkTrial(row, null)
  return row
}

async function follow(mode, original) {
  const replay = await trial(mode, original.id)
  const removal = await trial(mode, null)
  return { replay, removal, minimal: reproduced(original, replay, removal) }
}

async function measure() {
  const runs = []
  const baseline = await control('protected')
  const schedule = plans(baseline.calls, true)
  for (const mode of modes) {
    const start = mode === 'protected' ? baseline : await control(mode)
    const blocks = []
    let reference
    for (const { seed, policy, ids } of schedule) {
      const rows = []
      for (const id of ids) rows.push(await trial(mode, id))
      reference ??= rows.filter(violation).map(row => row.id)
      const followups = []
      for (const row of rows.filter(violation)) followups.push(await follow(mode, row))
      blocks.push({ seed, policy, rows, stats: score(rows, reference), followups })
      if (policy === 'full' || blocks.length % 6 === 1) console.error(mode, blocks.length)
    }
    runs.push({ mode, start, blocks, end: await control(mode) })
  }
  return { version: 1, node: process.version, runs, race: await trial('protected', 3, true) }
}

function summarize({ runs }) {
  for (const { mode, blocks } of runs) {
    for (const policy of new Set(blocks.map(block => block.policy))) {
      const group = blocks.filter(block => block.policy === policy)
      const sum = fn => group.reduce((n, block) => n + fn(block.stats), 0)
      const followups = group.flatMap(block => block.followups)
      console.log(mode, policy, JSON.stringify({
        invalid: sum(s => s.invalid), discoveries: sum(s => s.found.length),
        misses: sum(s => s.misses.length), censored: sum(s => Number(s.censored)),
        us: sum(s => s.us), minimal: followups.filter(f => f.minimal).length,
        followupUs: followups.reduce((n, f) => n + f.replay.us + f.removal.us, 0)
      }))
    }
  }
}

const digest = report => createHash('sha256').update(JSON.stringify(report)).digest('hex')
const [command, path, raw] = process.argv.slice(2)
if (command === 'run') {
  const report = await measure()
  check(report)
  const data = JSON.stringify({ digest: digest(report), report }).replaceAll('{"seed"', '\n{"seed"')
  writeFileSync('artifacts/durable.json', data + '\n')
  summarize(report)
} else if (command === 'check') {
  const data = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(data.digest, digest(data.report))
  check(data.report)
  summarize(data.report)
} else if (command === 'replay' && modes.includes(path) && /^[0-5]$/.test(raw)) {
  const original = await trial(path, Number(raw))
  const result = await follow(path, original)
  console.log(JSON.stringify({ original, ...result }, null, 2))
  if (original.status === 'invalid' || result.replay.status !== original.status || result.removal.status !== 'pass'
    || (violation(original) && !result.minimal)) process.exitCode = 1
} else {
  throw new Error('usage: run | check FILE | replay protected|diagnostic ID')
}
