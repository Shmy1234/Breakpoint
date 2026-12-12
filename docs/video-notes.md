# Video notes

Facts for the walkthrough. Every number is simulated: it comes from the seeded in-process checkout fixture with deliberately planted bugs, not from real services.

## Demo command

From a clean clone, at the repository root:

```sh
go run ./cmd/breakpoint demo
```

This writes `artifacts/demo/index.html`, `evidence.json` and `results.md`, then opens the report. Use `-no-open` in a headless shell. The checked-in copy at `demo/index.html` is byte-identical to fresh output (a Go test checks this) and opens offline from disk. Record at 1440 px wide.

## Click path

1. Overview: read the incident chronology on the left and its campaign evidence list.
2. Service dependency graph: pick `inventory` in "Highlight service". The graph and the dependency table highlight together.
3. Incident chronology: select `stock-never-negative`. The reproduction drawer under the graph switches to that case and the `orders > inventory` edge highlights.
4. Fault reduction replay (nav link "Fault replay"): press Play, or use "Next step" and the slider. Frames go 8, 3, 2, 1 orders with one `orders > inventory` latency fault. Open "Read accepted reduction steps", then compare the original and minimized traces for order o3. The highlighted rows are the calls that touch the faulted dependency.
5. Fault campaign: tick "Violations only".
6. Reproductions: with `stock-never-negative` selected, press "Copy command" in the drawer, paste it in a terminal at the repository root and show `VIOLATION stock-never-negative: stock of gizmo is -1` with exit code 1.
7. Baselines: the strategy comparison table.

## Numbers to say

| Number | Label | Source |
|---|---|---|
| 3 distinct invariant failures in a 20-experiment ranked campaign (seed 1234, 8 orders) | Simulated, replay-verified | Overview tiles in `demo/index.html`; `sh scripts/results.sh` |
| First failing experiment: 1 of 20 in that campaign | Simulated | Same |
| Runs with a failure over seeds 1 to 20, 5 experiments each: ranked 20/20, random 19/20, exhaustive 20/20 | Simulated | `demo/results.md`; `go run ./cmd/breakpoint compare -repeats 20 -budget 5` |
| Mean experiments to first failure, counting only runs that found one: ranked 1.00, random 2.21, exhaustive 3.00 | Simulated | Same |
| Every reported failure shrinks from 8 orders to 1 order with 1 fault, and the minimized case replays the same violation | Simulated, replay-verified | `demo/results.md`, Reproductions section |

Say the caveat with the comparison: ranking uses fixture-specific hints, so this does not show an advantage on real services.

## Design idea to highlight

A failure is only reported once it is small and replayable. Delta debugging removes orders and faults while the same invariant still breaks, then the minimized scenario is replayed from its seed before it reaches the report. The viewer gets a one-line command that exits 1, and the fault reduction replay shows each accepted step.
