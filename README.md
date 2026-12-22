# Breakpoint | Make reliability failures small enough to explain

A checkout can succeed twice and still be wrong. Breakpoint injects faults into a seeded checkout, shrinks a failing workload and replays it against the same business rule.

Built by [Sahil Regonda](https://github.com/Shmy1234) | Go 1.23+ | Standard library only | Seeded in-process simulation | Offline HTML + JSON evidence

![Breakpoint report with the incident chronology, the checkout dependency graph and the implicated orders to inventory edge highlighted](docs/images/report-desktop-dark.png)

## Reproduce a stock failure offline

Use Go 1.23+ and a JavaScript-enabled browser. From the repository root in Bash or Git Bash, build the standard-library CLI. The demo needs no services, credentials or package install.

```sh
go build -o breakpoint.exe ./cmd/breakpoint
./breakpoint.exe demo -no-open
```

Open `artifacts/demo/index.html` directly, or try the [checked-in report](demo/index.html). Select **stock-never-negative** in the chronology. The highlighted orders-to-inventory call reserves stock, loses its reply and runs again on retry. Under **Fault reduction replay**, use **Next step** to follow 8, 3, 2 and 1 orders. **Violations only** leaves 6 of 20 experiments across three invariants.

Check the adjacent `evidence.json`. The first entry in `campaign.Search.Experiments` reports negative stock for both gadget and gizmo. The reducer preserves the invariant, so the first failure's original detail names gadget while `campaign.Failures[0].Minimal` keeps only two units of gizmo in order o3. Try an invalid quantity, then run the corrected command separately.

```sh
./breakpoint.exe replay -seed 1234 -faults 'orders>inventory:latency' -orders o3:gizmo:0
./breakpoint.exe replay -seed 1234 -faults 'orders>inventory:latency' -orders o3:gizmo:2
```

Zero gives `quantity must be a positive integer` (exit 2). The retry prints `stock gizmo=-1` and `VIOLATION stock-never-negative` (exit 1 confirms reproduction). Check `echo $?` immediately after each command. Demo exits 0 on successful reporting. The browser plays recorded steps. The CLI reruns the simulation.

**Walkthrough video:** [watch the two-minute demo](docs/media/walkthrough.mp4). It walks through the real app, the key code and the measured results, with music, sound effects and burned-in captions. An [SRT copy](docs/media/walkthrough.srt) and the [image credits](docs/media/walkthrough-credits.md) are alongside.

## Where random found more failures

The [synthetic SQLite checkout](benchmark/durable/README.md) restarts a loopback worker and retries the same request. With payment deduplication deliberately disabled, a lost charge reply (ID 3) or rejected fulfillment (ID 4) left a payment without an order. Retry produced two 500-cent payments for one order.

Each mode had one six-fault reference run. For each of ten seeds, each policy then tried **three of six** faults, continuing after a hit. Each reference failure found in a block counts as a hit and each omitted failure as a miss. A block with no discovery is censored at three attempts.

| Diagnostic policy | Hits | Misses | Censored blocks |
| --- | ---: | ---: | ---: |
| Ranked | 5 | 15 | 5/10 |
| Random | 11 | 9 | 1/10 |
| Systematic | 0 | 20 | 10/10 |

Frequency ranking spent two slots on quotes. Systematic order stopped at IDs 0 through 2. Random reached both failure IDs more often overall. Including the two reference hits, **18 observations represent two fault cases**. All repeated and cleared when the fault was removed. With unique payment keys, the protected reference found no violations, so all 30 partial blocks were censored with zero reference misses. Overlapping retries passed with serialized writes. These [records](benchmark/durable/measured.json) cover one synthetic catalogue.

## Other execution modes

- [Live CLI](docs/release.md) runs bundled payments or inventory child processes and checks a local ledger after a crash or timeout.
- The [Online Boutique experiment](benchmark/README.md) ran upstream currency and mock payment services locally after setup. All 180 injections interrupted calls as expected and all 60 paired controls passed. All 30 six-attempt blocks were censored. No policy demonstrated an advantage.

## Seeded simulation

The bundled checkout has deliberately planted bugs. The [six-run library](site/data/runs/index.json) and [seed 1234 campaign](site/data/runs/ranked-seed-1234-b20.json) use the simulator.

Default discovery uses seed 1234, 8 orders and runs 20 of the 20 budgeted experiments. Baselines use seeds 1 through 20, 8 orders per seed and 5 experiments per strategy per seed.

| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |
|---|---:|---:|---:|
| ranked | 20/20 | 1.00 | 2.00 |
| random | 19/20 | 2.21 | 1.60 |
| exhaustive | 20/20 | 3.00 | 1.00 |

The mean to first includes runs that found a failure. The random strategy missed in 1 run. All 3 discovered cases reduce from 8 orders to 1 order and 1 fault **in simulation**.

Ranking uses hints about the same fixture's invariant owners and planted bugs. These results show the lab working and do not establish a general advantage over random search.

Reproduce every campaign and comparison figure above with `sh scripts/results.sh` (PowerShell: `powershell -File scripts/results.ps1`). These regenerate ignored `artifacts/demo/index.html`, `evidence.json` and `results.md`. Compare directly with `go run ./cmd/breakpoint compare -repeats 20 -budget 5`. Source snapshots: [JSON evidence](demo/evidence.json), [results](demo/results.md), and [walkthrough notes](docs/video-notes.md).


## How the simulation works

[Filibuster](docs/upstream-audit.md) tracks call-path positions with an execution index. Breakpoint targets a caller-to-callee edge, so the same edge reached by two different paths shares a fault selector.

- **Report only reproducible failures.** Delta debugging removes orders and faults while preserving the same violated invariant. Each minimized scenario is replayed from its seed before it enters the evidence bundle.
- **Rank with trace structure and business ownership.** Mutation flags, invariant-owner hints and call count prioritize internal dependency edges. This makes the heuristic explainable, but the fixture-specific hints limit conclusions about general search performance.
- **Make retries observable.** Simulated latency runs the callee but loses the first response; retrying a non-idempotent charge or stock decrement exposes the planted bugs. Error, crash and partition have distinct semantics.
- **Own nondeterminism.** Each run owns its state and virtual clock, with an explicitly seeded PCG source. File output and browser launching stay at the CLI boundary.
- **Keep evidence inspectable offline.** HTML includes no remote assets, dynamic evidence is template-escaped, and core evidence remains readable without JavaScript. Reduced-motion users retain the step controls and slider.

## System Architecture

```mermaid
flowchart LR
    CLI["Go CLI"] --> Workload["Seeded checkout simulation"]
    Workload --> Spans["Baseline spans"]
    Spans --> Graph["Dependency graph"]
    Graph --> Search["Ranked / random / exhaustive"]
    Search --> Inject["Isolated fault experiments"]
    Inject --> Check["Business invariant checks"]
    Check --> Minimize["Delta debugging"]
    Minimize --> Replay["Deterministic replay check"]
    Replay --> Output["HTML report + JSON evidence"]
```

The core uses only the Go standard library. Simulation state and virtual time belong to each run. Randomness uses an explicitly seeded PCG source. File writes and browser launching live at the CLI boundary. See [architecture](docs/architecture.md) for package direction and fault semantics.

| Real package | Responsibility |
| --- | --- |
| [cmd/breakpoint](cmd/breakpoint), [internal/cli](internal/cli) | Composition, commands, file output and OS browser boundary |
| [internal/trace](internal/trace), [internal/fault](internal/fault) | Dependency graph and fault catalogue |
| [internal/shop](internal/shop), [internal/invariant](internal/invariant) | Seeded checkout execution and business checks |
| [internal/campaign](internal/campaign), [internal/minimize](internal/minimize) | Search, strategy comparison, reduction and replay verification |
| [internal/report](internal/report) | Self-contained HTML, replay controls and evidence presentation |

## Web Workspace

The `site/` folder is a Next.js workspace over the same seeded Go engine runs: a guest demo, a personal library, fault discovery, incident timeline, scenarios, reports and an incident copilot.

![Breakpoint homepage with the seeded fault reduction figure](docs/images/site-home-dark.png)

![Breakpoint workspace dashboard in light mode](docs/images/site-dashboard-light.png)

**Look and motion.** The hero pairs the storm-front scenery with a fault reduction figure built from the seed 1234 run, where the failing workload shrinks from 8 orders to 1 and a scan sweep passes over the trace. Dashboard metrics count up from real run data, cards enter with a short stagger, the dependency graph draws its edges in, scenario panels reveal on scroll, and surfaces carry a soft accent gradient, glass blur and a fine grain layer. Every animation is disabled under `prefers-reduced-motion`.

```sh
cd site
npm install
cp .env.example .env.local
npm run dev
```

With no `DATABASE_URL` the site uses an embedded PGlite database under `site/.local-pg`. Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` for Playwright.

<details>
<summary>Dark homepage and light dashboard variants</summary>

![Breakpoint homepage in light mode](docs/images/site-home-light.png)

![Breakpoint workspace dashboard in dark mode](docs/images/site-dashboard-dark.png)

</details>

## Report and CLI

Run `go run ./cmd/breakpoint demo` to open the report automatically. The output directory also includes `results.md`.

<details>
<summary>Reproduction drawer, mobile layout and dependency graph</summary>

![Breakpoint reproduction drawer and fault reduction replay](docs/images/report-desktop-light.png)

![Breakpoint mobile report](docs/images/report-mobile.png)

![Breakpoint mobile reproduction drawer](docs/images/report-mobile-reproduction.png)

![Trace-derived dependency graph](docs/images/dependency-graph.svg)

</details>

### CLI reference

```sh
go run ./cmd/breakpoint discover -seed 1234 -strategy ranked -budget 20 -report artifacts/report.html
go run ./cmd/breakpoint discover -strategy ranked -budget 20 -stop-on-first
go run ./cmd/breakpoint compare -repeats 20 -budget 5
go run ./cmd/breakpoint replay -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1
go run ./cmd/breakpoint minimize -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1,o2:gadget:1
```

Discovery runs its bounded single-fault budget by default. Use `-stop-on-first` to end discovery after the first experiment that violates an invariant. The demo and comparison runs use the full budget.

Use `-h` after a command to see its flags. `RANDOM_SEED` supplies the default seed; explicit `-seed` takes precedence. The demo writes to `artifacts/demo` by default; `-out` selects another directory.

## Verification & Reproducibility

```sh
sh ./verify --fast
sh ./verify --full
node scripts/check-report.mjs demo/index.html
node --test scripts/check-report.test.mjs scripts/report-interactions.test.mjs
```

Go and Python are required by the verifier; Node is required by the report harness. Fast verification checks documentation, hygiene, gofmt, vet and Go tests. Full verification also checks branch diff and commit policy.

The harness checks script parity, accessibility structure, README metrics and modeled color contrast. Go tests check fresh-demo byte parity and accepted reductions. See [verification results](PROGRESS.md).

## Scope & Limitations

- Discovery uses the bundled simulation. The [live CLI](docs/release.md) also runs local payments or inventory child processes with crash and latency injection. The fixture intentionally models double charge, repeated stock decrement and unrecovered shipping failure after payment.
- Search tests one fault at a time. Baseline means describe the fixture and count only runs that found a failure for mean-to-first.
- Formal owner acceptance tests and the spec remain pending. Race detection, broader display/assistive-technology coverage and real-service validation are outside the demonstrated evidence.
- The report visualizes recorded experiments; its browser controls do not execute remote fault injection.
