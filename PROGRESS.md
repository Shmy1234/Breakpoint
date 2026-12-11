# PROGRESS

## Current state
Branch `agent/v1-finish`, branched from `origin/main` after base PR #4. The finish pass is committed as small logical changes. Nothing is pushed. Go is not installed in the authoring environment, so the Go code and tests were reviewed by reading only; Linux CI is the first real compile and test run for them.

## What is implemented
- One-command seeded showcase: `go run ./cmd/breakpoint demo`. It writes a report, evidence and results, then requests a default-browser launch. `-no-open` supports headless use.
- Trace-derived dependency graph; ranked, random and exhaustive single-fault campaigns; business invariants; minimization and deterministic replay checking.
- Replay fault arguments are shell-quoted; invalid campaign and repeat sizes are rejected; nested report directories are created.
- Self-contained offline snapshot at `demo/index.html` with captured simulated evidence and results beside it.
- Dark/light dashboard with graph/table alternatives, experiment filters, URL state, copy feedback and empty/error states. Evidence is readable without JavaScript.
- Recruiter README with problem, workflow, mermaid architecture, one-command demo, simulated results and limits. Its graph image comes from the captured report; `node scripts/export-graph.mjs` regenerates it.
- `node scripts/check-report.mjs [report.html]` checks inline script syntax, parity with the embedded report source and modeled dark/light/print contrast, without Go.

## Verification
Measured:
- `node scripts/check-report.mjs`: PASS for `demo/index.html` (27 declared color pairs; ratios are modeled from CSS, not browser pixels).
- `node --check` on both scripts: PASS. `git diff --check`: PASS.
- Captured strategy values in `demo/evidence.json` match the README and `demo/results.md`. This checks consistency of existing simulated evidence, not a new run.

Not run here:
- `./verify --fast` and `./verify --full`: Go and gofmt are not installed locally. Run them in the devcontainer or rely on CI.
- Go tests (including the new demo, validation and replay-quoting tests): result unknown.
- Browser rendering, responsive layout, keyboard paths, clipboard, printing, default-browser launch and axe/WCAG review.

Known failing tests: none observed; the Go suite has not run on this branch.

## Scope and limits
- All reliability results are simulated against deliberately planted bugs; ranking uses fixture-specific invariant hints. No real-process or network faults, Docker, OpenTelemetry SDK/exporter or production performance numbers.
- Spec approval and formal acceptance tests are pending. Campaigns use the full bounded budget, which differs from the draft early-stop requirement.
- Protected paths changed: none.

## Next
Let CI run on the PR, then review the demo in a real browser (dark/light, narrow screen, keyboard, print) and resolve the draft-spec early-stop difference.
