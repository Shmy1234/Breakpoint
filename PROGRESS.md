# Breakpoint progress

## 21 December 2026, issue #22

PR #20 remains on feat/durable-checkout-19. Baseline fast 20261222T022422Z
counted a production crash as a timeout. With a controlled 650 ms delay
after persistence, the old worker timed out for both exit 3 and exit 2.
Closing worker stdout before teardown preserved the crash and rejected
exit 2. Close errors return 2. The 500 ms response deadline, latency
timeout, ledger sync, process cleanup and recovery assertions are unchanged.
All five report tests passed after targeting the strategy row in the README.

Keep the PR open for separate review fixes covering malformed durable
observations and unexpected worker exits after listen. Re-review both
before merge. Frozen evidence and schedules are unchanged.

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
adjacent .Breakpoint-go1.27.5/bin. Use .git/tmp for TEMP and TMP,
.git/gocache for GOCACHE, .git/gopath for GOPATH and GOFLAGS=-p=1.
Use Node 26.13.1. Rebuild artifacts/breakpoint.exe before a new run.
The durable CLI needs no upstream setup. The historical benchmark
uses .git/boutique. Leave timing thresholds unchanged.
