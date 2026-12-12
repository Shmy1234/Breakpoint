# Upstream audit (2026-12-12)

Sources were read at pinned commits. No code was copied.

| Upstream | SHA | License | Activity | Source read | Deps / compute | Decision |
|---|---|---|---|---|---|---|
| chaos-mesh/chaos-mesh | f30e557 | Apache-2.0 | active (pushed 2026-12-11) | `api/v1alpha1/networkchaos_types.go`: `NetworkChaosSpec`, `DelaySpec`, `LossSpec`, `NetworkChaosPartitionBehavior` | Kubernetes, privileged daemon | Benchmark vocabulary only (delay/loss/partition map to our fault kinds). Defer adoption: needs a cluster and privileges. |
| filibuster-testing/filibuster | fa0dd3a | Apache-2.0 | archived 2022 | `filibuster/execution_index/__init__.py`: `execution_index_new/push/pop/tostring` | Python, instrumented services | Adopt the idea: a fault is keyed by call-path position, which our `caller>callee` edges approximate. Not a dependency. |
| GoogleCloudPlatform/microservices-demo | d2e4dbd | Apache-2.0 | active | `src/checkoutservice/main.go`: `main`, `initTracing`, `mustConnGRPC` | gRPC, OTel, 11 services | Benchmark topology shape (checkout → payment/shipping/email). Defer: too heavy for a CPU fixture. |

## Contracts and invariants
- Faults target only edges of the owned demo; any other edge is rejected.
- `no-double-charge`: each order id appears at most once in the payments ledger.
- Simulated output is labelled "simulated". `breakpoint live` output is labelled "real worker processes".

## Architecture of the live slice
`internal/live` runs the payments step as a real child process (`breakpoint payments-worker <ledger>`). The orchestrator sends one charge per line and retries once on worker death. With `-fault crash -target ID`, the worker writes the charge durably and exits with code 3 before acknowledging. The retry then charges again, and the ledger file shows the double charge.

## Test plan
- Unit: crash leads to 2 charges and 1 exit; no fault leads to no violation; an unknown crash target is rejected.
- CLI end-to-end with the built binary: crash exits 1, clean exits 0, bad target exits 2.

With `-fault latency -target ID`, the worker writes the charge and replies only after 3x the caller timeout. The caller kills the worker at the timeout and retries. The worker announces `ready` first, so its startup time never counts against the timeout.
