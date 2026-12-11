# PROGRESS

## Current state

Branch `agent/v3-design` is based on `origin/main` and redesigns Breakpoint's self-contained offline HTML report into an incident forensics console while preserving all simulation behavior, CLI flags, data schemas, and simulated result labels.

Key changes on this branch:
- System appearance support: the offline report honors `prefers-color-scheme: light` until the theme toggle sets an explicit `?theme=` URL parameter.
- Console workbench layout: gives the dependency graph primary horizontal room alongside a violation inspector that links directly to each replay-verified case (`#case-N`).
- Semantic dark, light and print color tokens, tabular numerals, refined typography/spacing scale, and reduced-motion/forced-colors/print support.
- Synchronized graph and dependency table service highlighting (`#service` and `?service=`, plus clickable SVG nodes) and fault-type campaign filtering (`#fault-kind` and `?kind=`) alongside search and violations-only filtering.
- Updated static report checker, interaction unit tests, exported dependency graph SVG, README screenshots, and design documentation (`.plans/breakpoint-design-spec.md`, `docs/design/report-console.md`).

## Measured verification

| Check | Result |
|---|---|
| Go `gofmt`, `go vet`, `go test` | Verified locally with Windows Go (all 9 Go packages pass, including byte parity between `demo/index.html`, `demo/evidence.json`, `demo/results.md` and freshly generated demo output). Final `./verify --full` run recorded before push. |
| Node report static check (`node scripts/check-report.mjs`) | Passed for `demo/index.html` and empty campaign (`artifacts/design-empty.html`): inline JS syntax, Go source parity, accessibility structure, README metric parity, and 59 declared color pairs. |
| Node unit tests (`node --test scripts/check-report.test.mjs scripts/report-interactions.test.mjs`) | 14 passed, 0 failed (covers source parity, contrast regression, README parity, system appearance, URL filter restoration, Escape/clear behavior, service highlight sync, fault-type filtering, and clipboard fallback). |
| Modeled contrast | All 59 declared CSS color pairs passed WCAG AA thresholds. Lowest text ratios: 5.43:1 dark, 5.95:1 light, 6.77:1 print. Lowest UI/control ratios: 4.21:1 dark, 4.11:1 light. |
| Playwright + Chrome 158.0.8127.108 + axe-core 4.14.1 | Zero axe violations across all 9 checks: 1440 px and 375 px in dark and light themes (both collapsed and expanded dependency table) plus 375 px light empty campaign. Zero page-level horizontal overflow at 1440 px and 375 px. System light preference applied with no `?theme=` query. Reduced motion reported `0s` transition duration. Keyboard walkthrough passed (skip link, theme toggle, service highlight, table disclosure, case anchor focus, search/Escape/fault-type/violations filters, reload persistence, clear focus restore, clipboard copy, clipboard failure fallback, error alert, no-JS fallback, print media). |
| Refreshed README captures | Visually inspected updated `docs/images/report-desktop-dark.png` (1440 x 1100), `docs/images/report-desktop-light.png` (1440 x 1100), `docs/images/report-mobile.png` (375 x 1580), and `docs/images/dependency-graph.svg`. |

All reliability numbers remain simulated and fixture-specific. Automated axe and targeted keyboard checks do not constitute full manual screen-reader or WCAG conformance certification; OS default-browser launch remains unverified in headless mode.

Protected paths changed: none.
