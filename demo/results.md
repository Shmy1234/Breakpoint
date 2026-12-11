# Simulated strategy comparison

Seeds 1..20; 5 experiments per strategy per seed; 8 orders per seed.

Mean to first includes runs with a discovered failure only. These are deliberately planted bugs in the bundled fixture.

| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |
|---|---:|---:|---:|
| ranked | 20/20 | 1.00 | 2.00 |
| random | 19/20 | 2.21 | 1.60 |
| exhaustive | 20/20 | 3.00 | 1.00 |

## Minimized reproductions (simulated)

- stock-never-negative: 8 -> 1 orders; 1 fault.
- no-double-charge: 8 -> 1 orders; 1 fault.
- paid-orders-ship: 8 -> 1 orders; 1 fault.
