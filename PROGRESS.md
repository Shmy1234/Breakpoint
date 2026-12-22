# Breakpoint progress

## 22 December 2026 UTC, issue #24

Untouched fast passed at 20261222T044159Z on 7e42387. From a fresh
git archive in Windows Temp, Go 1.27.5 built the CLI with GOPROXY=off.
Demo exited 0. Headless Edge offline opened the generated file, selected
the stock case, stepped 8/3/2/1 and filtered 20/6/20 including reset.
The command matched campaign.Failures[0].Command. Raw experiment 1
listed gadget and gizmo. Quantity zero exited 2. Separate replay of
o3:gizmo:2 exited 1 with gizmo stock -1 and stock-never-negative.

Node 26.13.1 passed all 49 report and benchmark tests. Static checks
passed on both HTML files including 37 modeled contrast pairs. Both
frozen benchmark JSON checks passed. Counting duplicate payments in
after.payments independently yielded 2 reference, 5 ranked, 11 random
and 0 systematic hits, only IDs 3 and 4. Protected had none. No new
timing run. The previous report audit recorded 15 passing Node tests,
zero axe violations, no overflow or page errors at 1440 and 375 px
on the earlier dark/light design. That audit was not repeated here.


## 21 December 2026, issue #23

Baseline fast passed at 20261222T032220Z. A protected row with extra
after.tag, matching replay, stats and digest counted as minimal. Missing
calls passed as invalid. A worker exiting after recording a charge could
produce a successful replay. Exact observations and effects now precede
classification. Worker exits abort through recovery unless the worker
acknowledges shutdown and exits cleanly.

All 34 Node tests passed. Both published and fresh durable reports
checked. The independent audit matched schedules, timing and totals
across 96 attempts per mode, 53 rejections and 43 losses each, zero
invalids. Protected had no violations and passed overlapping recovery.
All 18 diagnostic failures repeated and cleared on removal. Separate
replays confirmed IDs 3 and 4 in both modes. Synthetic checkout only.
Keep PR #20 open for re-review. Protocol and published data unchanged.

## 21 December 2026, issue #22

PR #20 remains on feat/durable-checkout-19. Baseline fast 20261222T022422Z
counted a production crash as a timeout. With a controlled 650 ms delay
after persistence, the old worker timed out for both exit 3 and exit 2.
Closing worker stdout before teardown preserved the crash and rejected
exit 2. Close errors return 2. The 500 ms response deadline, latency
timeout, ledger sync, process cleanup and recovery assertions are unchanged.
All five report tests passed after targeting the strategy row in the README.

## 21 December 2026, issue #19

Branch feat/durable-checkout-19. See [local checkout](benchmark/durable/README.md)
for the frozen protocol, CLI, raw observations, timing and limits. The
historical benchmark is unchanged apart from a documentation link.
All 24 historical and five new Node tests passed. Both published reports
checked. Protected recovery passed even with overlapping submissions.
Diagnostic IDs 3 and 4 produced duplicate payments. All 18 occurrences
replayed and cleared on removal. No upstream conclusion.

## Handoff

Use Git Bash ./verify --fast and ./verify --full. Go 1.27.5 is in the
adjacent .Breakpoint-go1.27.5/bin. Use the Windows user Temp directory for TEMP and TMP,
.git/gocache for GOCACHE, .git/gopath for GOPATH and GOFLAGS=-p=1.
Use GOPROXY=off, GOTOOLCHAIN=local and Node 26.13.1. Rebuild artifacts/breakpoint.exe before a new run.
The durable CLI needs no upstream setup. The historical benchmark
uses .git/boutique. Leave timing thresholds unchanged.
