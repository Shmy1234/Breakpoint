Status: draft, pending owner approval

# Breakpoint v0.1 base: spec

## Problem
Random fault testing repeats low-value experiments and misses failures that break business invariants. A platform engineer wants the few faults most likely to break an invariant tried first, and every failure reduced to a small replayable case.

## Users and workflow
A backend developer or SRE runs the reference checkout app under a seeded workload and collects traces. Breakpoint builds the service dependency graph from the traces, ranks single faults per dependency edge, runs experiments until an invariant is violated or the budget ends, minimizes the failing scenario, and prints a one-command repro plus a static HTML report.

## Scope
- Required core (this base version): simulated in-process checkout app (orders, inventory, payments, shipping, notifications, fraud) emitting OpenTelemetry-shaped spans; dependency graph from spans; fault catalogue (latency, error, crash, partition per edge); invariant checker; ranked, random and exhaustive single-fault strategies; delta-debugging minimizer; deterministic replay; CLI; static HTML report.
- First release: real processes or Docker Compose reference app with a fault proxy, real OpenTelemetry export, tracing overhead measurement.
- Later: Kubernetes, dashboards, broader fault scheduling.

## Non-goals
- Faults into unowned or unauthorized systems. Faults are applied only inside the bundled reference app.
- Claiming simulated faults prove real network-fault behaviour.
- Guaranteed increases in discovered bugs.

## Functional requirements
1. The reference app runs a seeded workload of orders and emits one span per service call with caller, callee, virtual start time, duration and mutation attributes.
2. The dependency graph is built from spans alone and lists every called edge with call count and whether the callee mutates state.
3. The fault catalogue contains four kinds (latency, error, crash, partition) for every edge in the graph, excluding the client entry edge.
4. Invariants checked after each run: no order is charged twice, stock never negative, every paid order ships.
5. A run with the same seed and fault plan yields identical spans and outcome.
6. Strategies ranked, random (seeded) and exhaustive choose the next single fault; discovery stops at the first violation or the budget.
7. A reported failure always carries a repro that, when replayed, reproduces the same violation; unverifiable failures are not reported.
8. The minimizer reduces a failing scenario (faults and orders) to a one-minimal case.
9. The CLI exposes discover, replay and compare; discover can write a static HTML report with graph, campaign table and failure detail.
10. Every number printed is labelled simulated.

## Nonfunctional requirements
- Standard library only; Go modules; runs on 2 vCPU, 4 GB RAM, 10 GB disk, CPU only; whole test suite under one minute.
- Deterministic: injected clock and seeded randomness only.

## Success criteria
Each maps to an acceptance test once the owner approves this spec (names are proposals, not yet created):
- same seed and plan give identical runs: `acceptance/determinism`
- every reported failure replays to the same violation: `acceptance/repro_reproduces`
- ranked finds a violation within the budget on the seeded fixture: `acceptance/ranked_finds_violation`
- minimized repro is no larger than the original and still fails: `acceptance/minimal_repro`
- faults never target anything outside the reference app: `acceptance/owned_app_only`

## Research hypothesis and evaluation protocol
- Hypothesis: trace-guided ranking finds a violation with fewer experiments than random or exhaustive single-fault search.
- Baselines: random (seeded permutation), exhaustive (fixed catalogue order).
- Metrics: experiments to first violation, distinct violations found within the budget, repro size after minimization.
- Protocol: seeds 1 to 20, equal budget per strategy. All results are simulated and apply to the bundled app only.

## Testing decisions
- Seams: the CLI (end to end), the campaign runner and the app run function.
- Good tests assert behaviour through those seams with seeded inputs; unit tests only for the minimizer and graph builder.

## Open questions
- Real OpenTelemetry SDK and Docker Compose in the first release, or processes only?
- Should ranking weights be configurable?
