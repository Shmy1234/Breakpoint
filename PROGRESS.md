# Breakpoint progress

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
