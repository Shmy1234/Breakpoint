Completes a seeded showcase of trace-guided reliability testing against the owned checkout simulation. One demo command discovers planted invariant failures, minimizes them, verifies replay, compares search strategies and requests a browser launch with a self-contained report.

- Adds HTML, JSON evidence and Markdown results generation, plus a checked-in offline demo.
- Quotes replay fault arguments, validates campaign sizes and creates nested report directories.
- Adds dark/light styling, graph/table views, URL filters, copy feedback and empty/error states.
- Improves small-label readability, button targets, narrow-screen metric sizing and print colors.
- Adds report source-parity and modeled contrast checks that run without Go.
- Replaces the README screenshot placeholder with the actual simulated dependency graph and a reproducible SVG export script.

Current verification, measured on `agent/v1-finish`:

```text
node scripts/check-report.mjs
Static report check passed: demo/index.html; script syntax, source parity and 27 declared color pairs. Browser accessibility remains unverified.

node scripts/check-report.mjs artifacts/demo/index.html
Static report check passed: artifacts/demo/index.html; script syntax, source parity and 27 declared color pairs. Browser accessibility remains unverified.
```

Both JavaScript files pass `node --check`. The graph export was run successfully. Color ratios are modeled from declared CSS colors; they do not establish rendered accessibility.

Baseline verification was attempted before edits:

```text
./verify --fast: PowerShell refused to execute the extensionless file (Access is denied).
sh ./verify --fast:
FAIL  docs       (python: command not found)
FAIL  hygiene    (python: command not found)
FAIL  go-format  (gofmt: command not found)
FAIL  go-lint    (go: command not found)
FAIL  go-tests   (go: command not found)
verify --fast: FAIL  (evidence: artifacts/verify/20261210T234356Z)
```

Go and Python are absent in this environment. Following the finish-run override, no toolchain setup was attempted. Go tests, demo regeneration through Go and full verification were skipped. Earlier passing logs reference a different HEAD and do not verify this branch's final state.

Browser host access is unavailable; native browser control was denied. Rendering, responsive layout, printing, keyboard behavior, clipboard, default-browser launch and axe checks remain unverified. Race detection, vulnerability audit, independent verification and owner acceptance remain pending.

All reliability results are simulated against intentionally planted bugs. The campaign evaluates its bounded budget and records the first failure; it does not implement the draft spec's early-stop requirement. There is no real-process fault injection or OpenTelemetry SDK/exporter.

Protected paths changed by this finish work: none. Ordered commit slices are recorded in `COMMIT_PLAN.txt`; no commits or public updates were made.
