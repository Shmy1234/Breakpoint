# Breakpoint progress

## 21 December 2026, issue #18

Branch feat/boutique-observed, PR #17. The benchmark now checks the
frozen schedules, timing, censoring and per-violation follow-ups. Each
injected fault is confirmed on a specific proxy invocation. The six
reported corruptions and the missed and misattributed faults reproduced
before the fix. The protocol at 689a550 and measured.json remain intact.

The pinned local rerun passed the baseline and 60 controls. Across 180
attempts there were 90 timeouts, 90 unavailable responses, no invalids
and no violations. All 30 blocks were censored. See benchmark/README.md
for elapsed times and limitations. Independent review of the new PR
head remains pending.

## Handoff

Run ./verify --fast and ./verify --full through Git Bash. On this Windows
host Go 1.27.5 is in the adjacent .Breakpoint-go1.27.5 directory. Use
the project-local .git/tmp for TEMP and TMP, .git/gocache for GOCACHE,
.git/gopath for GOPATH and GOFLAGS=-p=1. Keep test thresholds unchanged.
Run node --test benchmark/benchmark.test.mjs and node benchmark/check.mjs
benchmark/measured.json. Rebuild artifacts/breakpoint.exe before running
node benchmark/run.mjs and node benchmark/check.mjs artifacts/boutique.json.
The pinned upstream checkout is under .git/boutique.
