# Breakpoint | Make reliability failures small enough to explain

**A fault is useful only when it breaks a business invariant and survives reproduction.**  
**Breakpoint ranks trace-derived experiments, minimizes each failure, and verifies its replay before reporting it.**

Built by [Sahil Regonda](https://github.com/Shmy1234) | Go 1.23+ | Standard library only | Seeded in-process simulation | Offline HTML + JSON evidence

![Breakpoint report with the incident chronology, the checkout dependency graph and the implicated orders to inventory edge highlighted](docs/images/report-desktop-dark.png)

## In short

*Automated distributed systems debugging.* I built Breakpoint, a debugging tool with a Go engine that introduces failures into a checkout system and generates reproducible test cases. It reduced an eight-order failure to a single order and a delayed service call. In twenty simulated runs, my fault-ranking approach found a failure every time and needed about half as many experiments on average as random selection among successful runs.

**Walkthrough video:** [watch the two-minute demo](docs/media/walkthrough.mp4). It walks through the real app, the key code and the measured results, with music, sound effects and burned-in captions. An [SRT copy](docs/media/walkthrough.srt) and the [image credits](docs/media/walkthrough-credits.md) are alongside.

## Local Online Boutique benchmark

A separate [loopback experiment](benchmark/README.md) compared healthy-call frequency, seeded random order and systematic enumeration on the upstream currency and mock payment services. All 180 injected attempts produced expected interruptions. All 60 paired controls passed. No policy found a business assertion failure within six attempts per run, so these measurements show no discovery advantage.

## Headline Performance & Verification Metrics

The following table reports **simulated** results, using the bundled checkout fixture with deliberately planted bugs. Ranking uses fixture-specific hints; these results do not establish an advantage on real services.

| Evidence | Result | Provenance and reproduction |
| --- | --- | --- |
| Seeded library | 6 ranked runs, 120 experiments | [Run index](site/data/runs/index.json) |
| Five experiments per seed | Ranked found failures in 20/20 seeds vs 19/20 for random. Mean experiments to first failure among successful runs were 1.00 and 2.21 respectively. | [Comparison data](site/data/runs/ranked-seed-1234-b20.json) |
| Ranked campaign, seed 1234 | 3 distinct invariant failures in 20 experiments; first failing experiment 1 of 20 | Simulated, replay-verified; `sh scripts/results.sh` |
| Minimized reproductions | Every case: 8 orders to 1 order with 1 fault | Simulated, replay-verified; `sh scripts/results.sh` |
| Reduction replay for stock failure | 8, 3, 2, 1 orders; retained `orders > inventory` latency fault | Simulated recorded reductions; `go run ./cmd/breakpoint demo` |
| Report checks | 15 Node tests passed; 37 declared color pairs checked | Measured test result and modeled color contrast, respectively; [verification record](PROGRESS.md) |
| Recorded browser audit | 0 axe violations, 0 horizontal overflow, no page errors at 1440 px and 375 px, previous dark/light design | Measured historical checks; [verification scope](PROGRESS.md) |

Default discovery uses seed 1234, 8 orders and runs 20 of the 20 budgeted experiments. Baselines use seeds 1 through 20, 8 orders per seed and 5 experiments per strategy per seed.

| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |
|---|---:|---:|---:|
| ranked | 20/20 | 1.00 | 2.00 |
| random | 19/20 | 2.21 | 1.60 |
| exhaustive | 20/20 | 3.00 | 1.00 |

The mean to first includes runs that found a failure. The random strategy missed in 1 run. All 3 discovered cases reduce from 8 orders to 1 order and 1 fault **in simulation**.

Ranking uses hints about the same fixture's invariant owners and planted bugs. These results show the lab working and do not establish a general advantage over random search.

Reproduce every campaign and comparison figure above with `sh scripts/results.sh` (PowerShell: `powershell -File scripts/results.ps1`). These regenerate ignored `artifacts/demo/index.html`, `evidence.json` and `results.md`. Compare directly with `go run ./cmd/breakpoint compare -repeats 20 -budget 5`. Source snapshots: [JSON evidence](demo/evidence.json), [results](demo/results.md), and [walkthrough notes](docs/video-notes.md).


## Key Engineering Highlights & Tradeoffs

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

## 60-Second Interactive Demo

Requires Go 1.23+. From the repository root:

```sh
go run ./cmd/breakpoint demo
```

The command writes `artifacts/demo/index.html`, `evidence.json` and `results.md`, then opens the report. Use `-no-open` in a headless environment. For a zero-install preview, open the checked-in [demo/index.html](demo/index.html) directly; a Go test checks byte parity with fresh output.

1. Read the incident chronology and campaign evidence, then highlight `inventory` in the dependency graph and accessible table.
2. Select `stock-never-negative` in the chronology to open its reproduction and highlight its edge, then play or scrub **Fault reduction replay** through 8, 3, 2, 1 orders. Compare the retained order's original and minimized traces.
3. Filter **Violations only**, then copy a reproduction. This stock failure replay confirms the violation:

```sh
go run ./cmd/breakpoint replay -seed 1234 -faults 'orders>inventory:latency' -orders o3:gizmo:2
```

Replay exit code **1** confirms the invariant failure. Discovery/demo exit **0** after successful reporting; exit **2** indicates invalid input or an operational error.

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

The report harness checks inline script/source parity, accessibility structure, exact README metric/protocol parity and **37 declared color pairs** (modeled contrast). The recorded Node suite has **15 tests**, **0 failures**. Go tests include fresh-demo byte parity and accepted reduction coverage; use `go test -json ./...` to enumerate the current Go test count. Browser results in [PROGRESS.md](PROGRESS.md) are historical measured checks, not a full accessibility certification.

## Scope & Limitations

- Discovery uses the bundled simulation. The [live CLI](docs/release.md) also runs local payments or inventory child processes with crash and latency injection. The fixture intentionally models double charge, repeated stock decrement and unrecovered shipping failure after payment.
- Search tests one fault at a time. Baseline means describe the fixture and count only runs that found a failure for mean-to-first.
- Formal owner acceptance tests and the spec remain pending. Race detection, broader display/assistive-technology coverage and real-service validation are outside the demonstrated evidence.
- The report visualizes recorded experiments; its browser controls do not execute remote fault injection.
