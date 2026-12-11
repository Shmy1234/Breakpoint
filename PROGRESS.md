# PROGRESS

## Current state

Branch `agent/v2-polish` is based on `origin/main`. Discovery accepts `-stop-on-first` and reports the stop rule. Full-budget discovery is the default, and the seeded demo and comparison retain their full-budget behavior.

Campaigns validate bounds and strategy. Replay rejects duplicate orders, malformed order fields, unknown fault kinds and overlapping faults on an edge. CLI help exits successfully, stray arguments return a usage error, and generated replay commands quote order arguments when needed.

The offline report includes dark and light themes, keyboard navigation, URL-backed filters, clipboard feedback and a print view of the complete experiment table. The README links to the captured desktop dark, desktop light and mobile screenshots.

## Measured verification

| Check | Result |
|---|---|
| Baseline `verify --fast` | Initial attempt could not find Go or gofmt. Rerun on the unchanged branch with Linux Go 1.23.12 passed docs, hygiene, gofmt, vet and tests. Evidence run `20261211T113658Z`. |
| `verify --fast` and `verify --full` | Passed with Linux Go 1.23.12. All 9 Go test packages passed, including byte parity for the generated demo HTML, JSON and Markdown. Full verification also passed the diff guard and commit checks. Evidence run `20261211T114916Z`. |
| Node v26.13.1 | 11 passed, 0 failed. Syntax checks passed for the checker, both test files and the graph exporter. The checker passed for the checked-in demo, an early-stop report and an empty campaign report. |
| Simulated early-stop CLI smoke run | Exhaustive discovery with seed 1234 and budget 20 executed 3 experiments, recorded the first violation at experiment 3 and rendered the verified reproduction. The zero-order, zero-budget report showed no experiments. |
| Modeled contrast | All 40 CSS color pairs met their WCAG AA thresholds. Lowest text ratios were 7.60:1 dark, 5.95:1 light and 6.89:1 print. Lowest checked control ratios were 4.26:1 dark and 4.20:1 light. |
| Headless Chrome 158.0.8127.108 | Checked 1280px desktop and 375px mobile with no page-level horizontal overflow. Tab reached the skip link, and Enter focused main and toggled the theme. URL state restored 1 of 20 simulated experiments. Escape, Tab and Enter cleared filters and restored all 20. Clipboard reported success. Print media showed all 20 rows and hid the filter controls. Zero script exceptions were observed. |
| Screenshots | Dark and light desktop PNGs are 1280 ? 1200. The mobile PNG is 375 ? 1760. Desktop captures used Chrome's screenshot flag. Mobile used Chrome device emulation because the screenshot flag cropped a wider layout at 375px. All three captures were visually inspected. |

The Go verifier ran on a mirror of the tracked files under `artifacts/verification-tree`. The mirror keeps the repo-local Go distribution outside the verifier's gofmt scan. The Chrome smoke report and modeled color results are in `artifacts/chrome-report-check.json` and `artifacts/report-check.json`.

All reliability numbers remain simulated and fixture-specific. Verification covered declared color contrast and targeted keyboard behavior. Full WCAG conformance, assistive technology and the OS default-browser launcher remain unverified.

Protected paths changed: none. Pushes and merges: none.
