# Breakpoint progress

## 21 December 2026, issue #16

Branch feat/boutique-observed adds a healthy-count scheduler and a
loopback Online Boutique subset. See benchmark/README.md for setup,
limitations and measured results. The simulation remains separate.
The protocol was frozen in 689a550 before evaluation.

The measurement included 180 injected attempts and 60 block controls
plus the initial healthy trace. No invalid trials or violations occurred.
All 30 blocks were censored. Replay and minimization had no candidates.

## Handoff

Run ./verify --fast and ./verify --full through Git Bash. On this Windows
host Go 1.27.5 is in the adjacent .Breakpoint-go1.27.5 directory. Use
the project-local .git/tmp for TEMP and TMP, .git/gocache for GOCACHE,
.git/gopath for GOPATH and GOFLAGS=-p=1. The original recovery test
timed out under concurrent cold builds. Its thresholds are unchanged.
Run node --test benchmark/benchmark.test.mjs and node benchmark/check.mjs
benchmark/measured.json. The optional local integration run writes
artifacts/boutique.json. The upstream checkout is under .git/boutique.

The site and deploy settings are unchanged. Deployment still requires
the owner's production credentials.
