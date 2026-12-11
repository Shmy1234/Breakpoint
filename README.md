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

**A quick tour:** inspect the trace-derived graph, filter the experiment table, then copy a minimized reproduction. Run it from the repository root. Replay **exit code 1** confirms the invariant failure; discovery and demo exit 0 after successful reporting. Exit 2 indicates invalid input or an operational error.

![Trace-derived dependency graph of the bundled simulated checkout, from client through orders to inventory, payments, shipping, notifications and fraud](docs/images/dependency-graph.svg)

Baseline service calls above are **simulated**. The dashboard adds experiment outcomes and replay commands to this graph. Regenerate this image from a report with `node scripts/export-graph.mjs`.

## Why this exists

Random fault selection spends a limited experiment budget on dependencies that may not affect important business state. Breakpoint explores whether trace-derived mutation and invariant-owner hints can put useful faults earlier in that budget.

The owned fixture deliberately contains a retry that charges twice, a repeated stock decrement, and an unrecovered shipping failure after payment. The lab discovers those failures; it does not repair the planted application bugs.

## What works

- Seeded checkout workload and virtual time with trace-shaped spans.
- Latency, error, crash and partition simulation on internal dependency edges.
- Ranked, seeded-random and exhaustive single-fault search.
- Checks for double charging, negative stock and paid orders that never ship.
- Delta debugging over faults and orders; deterministic replay verification before reporting.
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

These scripts regenerate `artifacts/demo/index.html`, `evidence.json` and `results.md`. JSON includes the baseline spans, campaign, minimized cases and comparison aggregates. Refresh the checked-in snapshot with `sh scripts/results.sh -out demo`. Default discovery uses seed 1234, eight orders and a full single-fault budget. Baselines use seeds 1 through 20, eight orders per seed and five experiments per strategy per seed.

| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |
|---|---:|---:|---:|
| ranked | 20/20 | 1.00 | 2.00 |
| random | 19/20 | 2.21 | 1.60 |
| exhaustive | 20/20 | 3.00 | 1.00 |

The mean to first includes runs that found a failure only; random missed in one run. All three discovered invariant cases in the default full campaign reduce from eight orders to one order and one fault **in simulation**. The output scripts produced these values; they are not production measurements.

Ranking uses hints about the same fixture's invariant owners and planted bugs. These results show the lab working and do not establish a general advantage over random search.

## CLI

```sh
go run ./cmd/breakpoint discover -seed 1234 -strategy ranked -budget 20 -report artifacts/report.html
go run ./cmd/breakpoint compare -repeats 20 -budget 5
go run ./cmd/breakpoint replay -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1
go run ./cmd/breakpoint minimize -seed 1234 -faults 'orders>payments:latency' -orders o1:widget:1,o2:gadget:1
```

Use `-h` after a command to see its flags. `RANDOM_SEED` supplies the default seed; explicit `-seed` takes precedence. The demo writes to `artifacts/demo` by default; `-out` selects another directory.

## Verification and limits

Run `sh ./verify --fast` for docs, hygiene, gofmt, vet and tests; `sh ./verify --full` also checks the branch diff and commit policy. Go and Python are required by verification.

With Node.js, `node scripts/check-report.mjs` checks the checked-in demo's JavaScript syntax, source parity and modeled dark, light and print color contrast. To check a freshly generated report, run `node scripts/check-report.mjs artifacts/demo/index.html`. These checks need no Go toolchain; evidence is written to `artifacts/report-check.json`. They do not replace a browser accessibility audit.

- Faults operate inside an in-process, deliberately buggy fixture. There is no real network, process crash, Docker integration or OpenTelemetry SDK/exporter.
- Search tests one fault at a time and evaluates the bounded budget to discover distinct failures. It records the first failure but does not stop the campaign there; this differs from the draft spec's early-stop requirement.
- The displayed means are fixture-specific; no confidence intervals or production workload evaluation are provided.
- The latest polish checks passed for script syntax, source parity and 27 modeled color pairs. Go tests and the full verification suite could not be rerun here because Go and Python are missing; see [PROGRESS.md](PROGRESS.md) for the baseline failure logs and earlier evidence.
- Browser rendering, default-browser launch, mobile layout, print layout, keyboard interaction and axe accessibility checks remain unverified: the browser host is unavailable and native browser control was denied.
- The spec and formal owner acceptance tests remain pending. See [PROGRESS.md](PROGRESS.md) for verification evidence and handoff status.
