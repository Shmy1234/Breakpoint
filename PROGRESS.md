# PROGRESS

## Current state

Branch `agent/v4-polish` is based on `origin/main` and adds the signature fault reduction replay to the offline report, scoped to the owner's video walkthrough.

Key changes on this branch:
- `minimize.DDMinWithReductions` reports each accepted reduction; `campaign.Failure.ReductionSizes()` records order and fault counts per step.
- The report gains a "Fault reduction replay" section for the first failure: play, pause, step, reset and a slider over the recorded steps, plus the retained order's original and minimized traces side by side. It pauses when off screen or hidden, hides Play under reduced motion, and keeps the steps and traces readable without JavaScript.
- Report static checks cover the embedded replay script and the replay controls.
- `docs/video-notes.md` (demo command, click path, labeled numbers, design idea) and `docs/design/motion.md` (choreography sheet).
- Refreshed README screenshots and fixed broken separators in the README image links.

## Measured verification

| Check | Result |
|---|---|
| `./verify --fast` with Windows Go 1.23.12 | Pass: docs, hygiene, gofmt, go vet, go test (including byte parity between `demo/` and fresh demo output and the new reduction test). |
| `node scripts/check-report.mjs demo/index.html` | Pass, 59 declared color pairs. |
| `node --test scripts/*.test.mjs` | 14 passed, 0 failed. |
| Playwright + installed Chrome + axe-core, `file://` demo | Zero axe violations at 1440 px and 375 px in dark and light themes, zero horizontal overflow, no page errors. Replay step, reset and play advanced 8, 3, 2, 1 orders. Under reduced motion Play is hidden and the slider stays usable. Without JavaScript the 4 steps and 2 traces render. |
| Reproduction command | `go run ./cmd/breakpoint replay -seed 1234 -faults 'orders>inventory:latency' -orders o3:gizmo:2` printed `VIOLATION stock-never-negative` and exited 1. |

All reliability numbers remain simulated and fixture-specific. Automated axe checks do not establish full WCAG conformance.

Not done, by owner scope (video focus): forced colors, 200% zoom and 320 px sweeps, a full Prompt F QA pass and `docs/design/qa.md`.

Protected paths changed: none.
