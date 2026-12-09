# Architecture (v0.1 base, draft)

Dependencies point one way, top to bottom.

| Package | Responsibility | Depends on |
|---|---|---|
| `cmd/breakpoint` | composition root | cli |
| `internal/cli` | commands: discover, replay, minimize, compare | campaign, report, scenario, shop, invariant, fault |
| `internal/report` | static HTML report | campaign, trace |
| `internal/campaign` | ranking, strategies, discovery, comparison | invariant, minimize, shop, scenario, fault, trace |
| `internal/invariant` | business invariant checks | shop |
| `internal/shop` | simulated reference app, fault injection, span emission | scenario, fault, trace |

| `internal/scenario` | seed, fault plan, orders, repro encoding | fault |
| `internal/minimize` | generic delta debugging | none |
| `internal/trace` | spans and dependency graph | fault |
| `internal/fault` | fault kinds, parsing, catalogue | none |

## Reference app bugs (deliberate)
- orders retries a non-idempotent charge after a timeout: double charge.
- orders retries a non-idempotent stock decrement after a timeout: negative stock.
- orders never refunds when shipping fails after payment: paid order not shipped.

## Fault semantics
- latency: the first attempt of each call runs in the callee but the caller sees a timeout; retries are answered normally.
- error: the callee does not run, the caller sees an error.
- partition: the request is lost, the caller sees a timeout.
- crash: the callee runs once, then every later call to it fails.

## Ranking
Edge score from traces: callee mutates state, callee owns invariant state, call count. Response-lost kinds (latency, crash) rank above error and partition on mutating edges. This is a hypothesis under test, not a proven result.

## Time and randomness
The clock is virtual and owned by the run; randomness is a seeded PCG source passed in.

## Not verified
Go is not installed on the authoring machine; build and tests are verified by CI only.
