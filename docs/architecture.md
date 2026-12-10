# Architecture (showcase slice)

Dependencies point one way, top to bottom. The formal spec and owner acceptance remain pending.

| Package | Responsibility | Depends on |
|---|---|---|
| `cmd/breakpoint` | Composition root; OS browser launcher | cli |
| `internal/cli` | Demo, discover, replay, minimize, compare; file output | campaign, report, scenario, shop, invariant, fault, trace |
| `internal/report` | Self-contained HTML dashboard and baseline comparison | campaign, trace, fault |
| `internal/campaign` | Ranking, strategies, discovery, comparison | invariant, minimize, shop, scenario, fault, trace |
| `internal/invariant` | Business invariant checks | shop |
| `internal/shop` | Simulated checkout, fault injection, span emission | scenario, fault, trace |
| `internal/scenario` | Seed, fault plan, orders, repro encoding | fault |
| `internal/minimize` | Generic delta debugging | none |
| `internal/trace` | Spans and dependency graph | fault |
| `internal/fault` | Fault kinds, parsing, catalogue | none |

## Workflow and output

The `demo` command runs a ranked campaign, minimizes and verifies every discovered invariant failure, runs equal-budget baselines, then writes `index.html`, `evidence.json` and `results.md` to the chosen output directory. Only after writing the files does it call the injected browser launcher. `-no-open` supports headless environments.

The JSON envelope labels its data `simulated` and contains the full campaign, comparison aggregates, comparison budget and fault-free baseline spans. Nested domain values retain Go field names; spans use trace-shaped JSON field names. JSON is a reproducible demo artifact, not a versioned external ingestion API.

Go templates escape dynamic evidence. The report includes inline CSS and a small script, with no remote assets or runtime network requests. Core report evidence remains visible without JavaScript. Filters and theme are encoded in URL query parameters; section anchors support sharing within a report.

## Reference app bugs (deliberate)

- Orders retries a non-idempotent charge after a timeout: double charge.
- Orders retries a non-idempotent stock decrement after a timeout: negative stock.
- Orders never refunds when shipping fails after payment: paid order not shipped.

## Fault semantics

- Latency: the first attempt of each call runs in the callee but the caller sees a timeout; retries are answered normally.
- Error: the callee does not run; the caller sees an error.
- Partition: the request is lost; the caller sees a timeout.
- Crash: the callee runs once, then every later call to it fails.

These are simulated semantics. Fault plans are restricted to the owned app's internal edges.

## Ranking and limits

Edge score uses trace-derived mutation flags, invariant-owner hints and call count. Response-lost kinds rank above error and partition on mutating edges. The campaign evaluates its bounded catalogue and records the first failure separately; it currently does not implement the draft spec's early-stop mode.

Input boundaries reject negative budgets and workloads outside 0..10000 orders. Comparison accepts 1..1000 seeds. Discovery is bounded by the single-fault catalogue. There is no remote queue or concurrent application traffic.

## Time, randomness and I/O

The virtual clock and application state belong to each run. Randomness uses an explicitly seeded PCG source. CLI file writes and the injected browser launcher stay outside the simulation. The standard library is the only dependency.

## Validation boundary

The current polish pass checks the report's inline JavaScript syntax, parity with its embedded source and modeled contrast for dark, light and print colors using `node scripts/check-report.mjs`. `node scripts/export-graph.mjs` extracts the report's simulated graph into the standalone README image. These scripts inspect captured output; they do not execute the simulation or verify rendered layout.

Earlier Windows test and Linux cross-build logs are retained as historical evidence and refer to a different HEAD. Go and Python are unavailable in the current environment, so the final branch has not been compiled or tested here. Browser rendering, OS browser launch, race detection, independent verification and formal owner acceptance remain unverified. Current command evidence is in PROGRESS.md.
