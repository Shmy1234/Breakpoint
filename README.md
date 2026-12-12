# Breakpoint

Find reliability bugs from service traces, then shrink each failure into a deterministic replay.

Breakpoint is a Go reliability lab for backend developers and SREs. It builds a dependency graph from a bundled checkout simulation, ranks fault experiments, checks business invariants, and turns failures into small, replayable cases.

## Try the demo

For a zero-install preview, download this repository and open [demo/index.html](demo/index.html) in a browser. It works offline. Its [evidence](demo/evidence.json) and [results](demo/results.md) come from the seeded simulation.

Requires **Go 1.23 or newer**. No containers, external services, npm install, or runtime dependencies.

```sh
go run ./cmd/breakpoint demo
```

This command generates seeded sample data and opens `artifacts/demo/index.html` in your default browser. In a headless environment, run `go run ./cmd/breakpoint demo -no-open` and download/open that HTML file locally. The report is self-contained and can be hosted as a static page.

**A quick tour:** inspect the trace-derived graph, step through the fault reduction replay, filter the experiment table, then copy a minimized reproduction. Run it from the repository root. Replay **exit code 1** confirms the invariant failure; discovery and demo exit 0 after successful reporting. Exit 2 indicates invalid input or an operational error.

![Breakpoint dark report with simulated campaign counts and the checkout dependency graph](docs/images/report-desktop-dark.png)

[Light desktop report](docs/images/report-desktop-light.png) · [Mobile report](docs/images/report-mobile.png) · [Dependency graph SVG](docs/images/dependency-graph.svg)

## Why this exists

Random fault selection spends a limited experiment budget on dependencies that may not affect important business state. Breakpoint explores whether trace-derived mutation and invariant-owner hints can put useful faults earlier in that budget.

The owned fixture deliberately contains a retry that charges twice, a repeated stock decrement, and an unrecovered shipping failure after payment. The lab discovers those failures; it does not repair the planted application bugs.

## What works

- Seeded checkout workload and virtual time with trace-shaped spans.
- Latency, error, crash and partition simulation on internal dependency edges.
- Ranked, seeded-random and exhaustive single-fault search.
- Checks for double charging, negative stock and paid orders that never ship.
- Delta debugging over faults and orders; deterministic replay verification before reporting.
- A fault reduction replay in the report: play, step or scrub through each reduction delta debugging accepted for the first failure, with the retained order's original and minimized traces side by side. All frames come from the simulated run.
- A dark-first results dashboard with a light theme, accessible table alternative to the graph, filters, copy controls and empty/error feedback. Evidence remains readable without JavaScript.

## Architecture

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

## Reproduce the results

From the repository root:

```sh
sh scripts/results.sh
```

Windows PowerShell: `powershell -File scripts/results.ps1`, or run `go run ./cmd/breakpoint demo -no-open` directly if script execution is restricted.

These scripts regenerate `artifacts/demo/index.html`, `evidence.json` and `results.md`. JSON includes the baseline spans, campaign, minimized cases and comparison aggregates. Refresh the checked-in snapshot with `sh scripts/results.sh -out demo`. Default discovery uses seed 1234, 8 orders and runs 20 of the 20 budgeted experiments. Baselines use seeds 1 through 20, 8 orders per seed and 5 experiments per strategy per seed.

| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |
|---|---:|---:|---:|
| ranked | 20/20 | 1.00 | 2.00 |
| random | 19/20 | 2.21 | 1.60 |
| exhaustive | 20/20 | 3.00 | 1.00 |

The mean to first includes runs that found a failure. The random strategy missed in 1 run. All 3 discovered cases reduce from 8 orders to 1 order and 1 fault **in simulation**.

Ranking uses hints about the same fixture's invariant owners and planted bugs. These results show the lab working and do not establish a general advantage over random search.

## CLI

```sh
go run ./cmd/breakpoint discover -seed 1234 -strategy ranked -budget 20 -report artifacts/report.html
go run ./cmd/breakpoint discover -strategy ranked -budget 20 -stop-on-first
go run ./cmd/breakpoint compare -repeats 20 -budget 5
go run ./cmd/breakpoint replay -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1
go run ./cmd/breakpoint minimize -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1,o2:gadget:1
```

Discovery runs its bounded single-fault budget by default. Use `-stop-on-first` to end discovery after the first experiment that violates an invariant. The demo and comparison runs use the full budget.

Use `-h` after a command to see its flags. `RANDOM_SEED` supplies the default seed; explicit `-seed` takes precedence. The demo writes to `artifacts/demo` by default; `-out` selects another directory.

## Verification and limits

Run `sh ./verify --fast` for docs, hygiene, gofmt, vet and tests; `sh ./verify --full` also checks the branch diff and commit policy. Go and Python are required by verification.

With Node.js, run `node scripts/check-report.mjs` for JavaScript syntax, inline source parity, accessibility structure, README metric parity and modeled color contrast. Pass a report path to check a generated report. Results are written to `artifacts/report-check.json`. Run `node --test scripts/check-report.test.mjs scripts/report-interactions.test.mjs` to exercise the checker and report interactions.

- Faults run inside the bundled simulation. The fixture models latency, errors, crashes and partitions in process.
- Search tests one fault at a time. The displayed means describe the bundled fixture.
- The spec and formal owner acceptance tests remain pending. See [PROGRESS.md](PROGRESS.md) for the measured Go, Node and browser checks.
