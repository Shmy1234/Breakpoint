# PROGRESS

## Current state

Branch `design/v5` is based on `origin/main` and redesigns the offline report as a rainy incident room in matte midnight blue with one fixed palette.

Key changes on this branch:
- Layout: incident chronology on the left (cases in experiment order plus campaign evidence), the dependency graph in the center, and a reproduction drawer below the graph that shows the selected case.
- Selecting a case marks it current, opens it in the drawer and highlights its edge once. Edges implicated by any case are dashed. A new "Inspect dependency" select highlights one edge, its endpoints and its table row, and is kept in the URL as `edge`.
- The light theme, the theme button and all `prefers-color-scheme` handling are removed. Tests that asserted theme switching now assert the fixed palette and an error-free empty report.
- Fresh screenshots at 1440 x 900 and 390 x 844 in `docs/images/`.

## Measured verification

| Check | Result |
|---|---|
| `./verify --fast` with Windows Go | See PR body. |
| `go test ./...` | Pass, including byte parity between `demo/` and fresh demo output. |
| `node scripts/check-report.mjs demo/index.html` | Pass, 37 declared color pairs. |
| `node --test scripts/` | 15 passed, 0 failed. |
| Playwright + installed Chrome + axe-core, `file://` demo | Zero axe violations at 1440, 1024 and 390 px with a case selected, zero horizontal overflow. Under reduced motion Play is hidden. |

All reliability numbers remain simulated and fixture-specific. Automated axe checks do not establish full WCAG conformance.

Not done, by owner scope (video focus): forced colors, 200% zoom and 320 px sweeps, a full Prompt F QA pass and `docs/design/qa.md`.

Protected paths changed: none.
