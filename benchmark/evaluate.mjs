async function timed(run, id, now) {
  const start = now()
  const outcome = await run(id)
  return { ...outcome, ms: Math.round(now() - start) }
}

export async function evaluate(ids, run, now) {
  const attempts = []
  const followups = []
  let first = null
  const start = now()
  for (const id of ids) {
    const result = await timed(run, id, now)
    attempts.push({ id, ...result })
    if (result.status === 'violation') {
      first ??= { attempt: attempts.length, ms: Math.round(now() - start) }
    }
  }
  const ms = Math.round(now() - start)
  for (const { id, status } of attempts) {
    if (status !== 'violation') continue
    const replay = await timed(run, id, now)
    const remove = await timed(run, undefined, now)
    followups.push({ id, replay, remove })
  }
  return { attempts, first, ms, followups }
}
