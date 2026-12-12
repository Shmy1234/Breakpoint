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

## 2026-12-12: live process replay

- Upstream audit in `docs/upstream-audit.md`.
- New `breakpoint live -orders o1,o2 -crash-after-charge o1` runs the payments step as real child processes. A real worker exit after a durable charge, followed by a retry, double-charges o1 in the ledger (exit 1). Without the fault it exits 0. A bad target exits 2.
- Evidence: Go 1.24.6 (local toolchain in ignored `build/.go`), `GOFLAGS=-p=1`. `go vet ./...` is clean, and `go test ./...` passes in all 10 packages, including the built-binary CLI test.
- Gap: `./verify` gofmt walks `.`, so it scans `build/.go`. Run gofmt on `cmd internal` or keep the toolchain outside the repo. `./verify --fast` was not run end to end.
- Next gate: link the live ledger result into the topology report (payments edge) and run `./verify --fast` with the toolchain outside the repo.

## 2026-12-12 round 2: live minimization, topology report, verify green

- `breakpoint live -orders o1,o2,o3,o4 -crash-after-charge o3 -report out.html` runs real payments worker processes and observes 1 worker exit, with o3 charged twice in the ledger (exit 1). Delta debugging re-runs real processes to minimize the case to 1 of 4 orders and prints `repro: breakpoint live -orders o3 -crash-after-charge o3`. That repro replays to exit 1. The report adds a "Live process evidence" section bound to the orders > payments edge, beside the simulated topology.
- Tests: live unit tests (crash, clean, bad target, minimize, minimize with no violation), a report test (live section appears only in live reports), and CLI end-to-end tests with the built binary (crash, clean, bad target, then minimize, report and replay).
- Evidence (measured): `./verify --fast` PASS (docs, hygiene, go-format, go-lint, go-tests), artifacts/verify/20261212T125221Z. `node scripts/check-report.mjs` on the live report passed with 37 color pairs.
- Tooling resolved: Go 1.24.6 now lives in `%LOCALAPPDATA%/breakpoint-tools/go`, outside the repo, so gofmt no longer scans it.
- Milestone 3: in live reports the topology now marks the orders>payments edge itself (`live-edge` class, thicker danger stroke, label "N calls, live crash"). This is server-rendered, so it works without JS. `demo/index.html` was regenerated for the new CSS rule (only the stylesheet changed), and the parity test passes. `./verify --fast` PASS, artifacts/verify/20261212T125841Z.
- Gaps / next gate: Only the crash-after-charge fault is live. Latency and partition remain simulated. No browser or axe pass was run on the live report. `demo` does not include live evidence, so demo/ parity is unchanged.

## 2026-12-12 round 3: browser/a11y, live latency, release ZIP

- Browser + accessibility (measured): Playwright, installed Chrome and axe-core (wcag2a/2aa/21aa) on a live report at 1440, 1024 and 390 px gave 0 violations, no horizontal overflow, 0 JS errors, a visible live section and exactly one `g.live-edge`. The first run flagged 13 contrast nodes at 1440 px. They come from the case fade-in animation caught mid-transition, and the checked-in demo shows the same thing. After animations settle there are 0. The tools were loaded read-only from an existing local install, and the script lives outside the repo, so no repo dependencies were added.
- Live latency (measured, real processes): `-fault latency -target ID [-timeout D]`. The worker writes the charge and then replies after 3x the timeout. The caller kills it at the timeout and retries, so the ledger shows a double charge. The flags changed from `-crash-after-charge` to `-fault crash|latency -target`. `partition` exits 2 (not live).
- Bug found and fixed: under `go test` load, worker startup counted against the timeout, so the worker was killed before it wrote the charge and minimization saw no violation. The worker now sends a `ready` handshake. Tests now cover startup failure.
- Release: `sh scripts/release.sh [version]` writes `artifacts/release/breakpoint-<ver>-{windows-amd64,linux-amd64,darwin-arm64}.zip` (static CGO-free binary, LICENSE, README from `docs/release.md`) plus `SHA256SUMS`. Verified on 239aa82: all checksums OK, and a tampered zip fails `sha256sum -c` (exit 1). Clean unzip on Windows gave: discover+report 0, live crash 1 (repro `-orders o2 -fault crash -target o2` replays to 1), live latency 1, clean live 0, partition 2, unknown target 2, bad flag 2, bare `payments-worker` 2. Axe on the unzipped report: 0 violations.
- `./verify --fast` PASS at artifacts/verify/20261212T130745Z.
- Gaps / next gate: the linux and darwin archives were built but not executed (no such host here). `check-report.mjs` must run from the repo root. Live faults cover only the payments edge. Next: run the linux zip in a container or WSL if available, then extend live faults to orders>inventory.

## 2026-12-12 round 4: inventory and packaged replay

- Added bundled inventory crash and latency runs, one available unit per order and one synced reservation per ledger event. The report marks orders>inventory and shows the minimized command. Explicit positive timeouts survive replay. Restricted order IDs to simple CLI tokens and reject exhausted retries.
- Baseline and implementation `./verify --fast` passed (20261212T160717Z and 20261212T160850Z). The new CLI test first failed on unknown -service. Both faults now minimize three orders to b, replay to stock=-1 (exit 1), and a fresh control returns stock=0 (exit 0). This tests removal of the fault, not repair of a corrupted ledger.
- Built `sh scripts/release.sh local-inventory` under artifacts/release with explicit Unix executable modes. The previous Windows-built Linux ZIP had mode 0666. All three checksums verified. Ran `python scripts/smoke-release.py` on Windows amd64 and `wsl -d Ubuntu-24.04 -- python3 scripts/smoke-release.py` on Linux amd64. Both extracted packages passed discovery, invalid service rejection, crash and latency minimization and replay on both services, and clean controls.
- `node scripts/check-report.mjs artifacts/inventory.html` passed including 37 declared color pairs. No new browser/axe run. Darwin arm64 is built and checksummed only. Hosted CI and publication remain outside local scope. No protected paths changed.

## 2026-12-12 round 5 — same-ledger recovery

- Added optional live `-recover` for both local services. The worker reloads recorded IDs before readiness, deduplicates retries and replays through a fresh process on the same ledger. Existing duplicates remain violations. Each CLI invocation still uses temporary single-writer storage.
- Baseline and final fast verification passed (20261212T213855Z and 20261212T214230Z). Recovery tests initially failed on missing Config.Recover. One latency retry timed out before moving ledger reads ahead of readiness.
- Rebuilt local-recovery archives and verified all three hashes. Windows amd64 package smoke passed crash and latency repro, recovery and clean controls for payments and inventory. Linux and Darwin packages were not executed this round.

## 2026-12-12: targeted design fixes

- Removed the dot-grid background behind the dependency graph.
- Removed the boxed panel and nested active-case card in the left incident chronology column, replacing them with hairline dividers and a left accent rule.
- Changed `.eyebrow` labels from uppercase letter-spaced monospace to sentence-case body type.
- Regenerated `demo/index.html` and `docs/images/` screenshots.
- Verified with `go test ./...`, `node scripts/check-report.mjs demo/index.html` (37 color pairs), `node --test scripts/` (15 passed, 0 failed), and `GUARD_BASE=origin/main python scripts/guard.py`.
