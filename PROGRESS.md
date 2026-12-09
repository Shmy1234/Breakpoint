# PROGRESS (rewrite each session; newest state only; under 60 lines)

## Current goal
Base version v0.1 slice on branch `agent/v01-base`: draft spec, simulated checkout app, ranked fault discovery, minimizer, CLI, HTML report.

## What works (written, NOT verified locally)
Go is not installed on the authoring machine. All Go code and tests were written without compiling or formatting them. `./verify --fast` passed docs and hygiene; go-format, go-lint and go-tests could not run. CI is the first real check; expect to fix compile or gofmt errors.

- `internal/fault`: kinds (latency, error, crash, partition), parsing, catalogue
- `internal/trace`: spans, dependency graph from spans
- `internal/scenario`: seeded workload (PCG), repro command encoding
- `internal/shop`: in-process orders/inventory/payments/shipping/notifications/fraud app, virtual clock, fault injection, spans
- `internal/invariant`: no double charge, stock never negative, paid orders ship
- `internal/minimize`: generic delta debugging
- `internal/campaign`: ranked, random, exhaustive orderings; discovery; minimization; replay check; strategy comparison
- `internal/report`: static HTML report (graph, campaign table, repros)
- `internal/cli`, `cmd/breakpoint`: discover, replay, minimize, compare
- `docs/spec.md` (draft, pending owner approval), `docs/architecture.md`, `docs/adr/0001`

## How to run (needs Go 1.23)
```
go test ./...
go run ./cmd/breakpoint discover -seed 1234 -report artifacts/report.html
go run ./cmd/breakpoint compare -repeats 20
go run ./cmd/breakpoint replay -seed 1234 -faults orders>payments:latency -orders o1:widget:1
```
`replay` and `minimize` exit 1 when an invariant is violated.

## Not verified / limits
- Compilation, gofmt, vet, tests: unverified (no Go locally).
- All numbers are simulated. The ranking heuristic is checked against bugs planted in the same fixture, so a ranked win is not evidence for real systems.
- No OpenTelemetry SDK, Docker or fault proxy yet; spans are OpenTelemetry-shaped structs. Only the standard library is used, so no go.sum.
- Acceptance tests under `acceptance/` do not exist; names proposed in the spec.
- AGENTS.md layout and boundaries are protected and not updated; the owner should add the package layout from `docs/architecture.md`.
- No lint config (golangci-lint) exists; `.github/` is protected and untouched.

## Next (max 5, ordered)
1. Owner: approve or amend `docs/spec.md`, then add acceptance tests.
2. Fix whatever CI reports on first run.
3. Real-process reference app with fault proxy and OpenTelemetry export.
4. Tracing overhead and repeat/variation reporting; README with demo and architecture diagram.
5. WCAG check of the report in `./verify --full`.

## Open questions for human
- Real OpenTelemetry SDK and Docker Compose in the first release, or processes only?
