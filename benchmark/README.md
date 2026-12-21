# Reproduce the local checkout benchmark

Read [the frozen protocol](PROTOCOL.md) before interpreting the
[measured run](measured.json). The optional harness uses Git Bash,
Go 1.23+, Git, Node 22+ and npm. Use a disposable regular clone with
a .git directory. From its root, provision the upstream sources and
their exact npm lockfiles once with network access.

```sh
bash benchmark/setup.sh
mkdir -p artifacts
go build -o artifacts/breakpoint.exe ./cmd/breakpoint
```

On Unix omit the .exe suffix. The following steps work offline.

```sh
node --test benchmark/benchmark.test.mjs
node benchmark/run.mjs
node benchmark/check.mjs artifacts/boutique.json
node benchmark/check.mjs benchmark/measured.json
```

The [upstream release](https://github.com/GoogleCloudPlatform/microservices-demo/tree/cd1cb59f6fce3e2ccf08be7cea743e3784932d73)
uses Apache-2.0 in its LICENSE and both services' source headers.
Currency's package manifest says Apache-2.0. Payment's manifest says ISC.
Setup fetches the original checkout with notices intact. No upstream
source or dependency is redistributed. The lockfiles pin grpc-js
1.13.1 and proto-loader 0.7.13. Legacy peer resolution follows the
upstream dependency trees and installation scripts are disabled.

The launcher runs the original entry points in separate child processes
and replaces wildcard binding with ephemeral 127.0.0.1 ports before
loading either service. It disables profiling and trace export. Only
the local test proxy receives workload traffic and forwards it to
those two children. The services are stateless. Each attempt starts
with new stock, order and receipt collections and injection state.
Controls must match the healthy call sequence. Startup and reset
failures abort publication. The parent closes channels, stops the
proxy and terminates the children. No configurable target address.

Run `breakpoint schedule -counts '[1,2,1]' -seed 1` to inspect one
pairing. Divide each ID by two and round down to index the methods
array. Even IDs inject unavailability and odd IDs delay replies.
The Go command accepts only counts and a seed. The simulated fixture's
state owners, mutation flags and fault priorities never enter this path.

Each block includes the actual order, status and duration of each
attempt, two successful control checks, total search milliseconds,
first event or null, and any follow-up trials. Durations use a monotonic
clock rounded to milliseconds. An invalid attempt still consumes budget.
A violation is an assertion failure requiring review. Compare the replay
reason with the original and check that removal restores health before
claiming reproducibility. One removal is sufficient to test minimality
over the single-fault catalogue. No workload minimization is attempted.

## Measured outcome

Windows amd64, Go 1.27.5, Node 26.13.1, npm 11.20.0. Protocol and
scheduler commit 689a550. One initial healthy checkout observed
GetSupportedCurrencies, Convert, Convert, Charge. All 60 block controls
also passed. Each of the ten seeds per policy exhausted all six attempts.

| Policy | Timeouts | Unavailable | Invalid | Violations | Censored runs | Total search ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ranked | 30 | 30 | 0 | 0 | 10 | 5060 |
| Random | 30 | 30 | 0 | 0 | 10 | 5076 |
| Systematic | 30 | 30 | 0 | 0 | 10 | 5090 |

Time and attempts to first violation are right-censored at each block's
recorded duration and six attempts. No violation triggered replay or
minimization, so both used zero trials and zero time. Success rates for
those steps are undefined. The small differences in elapsed time include
local scheduling noise and provide no evidence of a discovery advantage.

Only two stateless upstream services participated. The controller,
order and inventory are synthetic. The checks cover returned prices,
receipts and local commit consistency. They cannot observe durable charges,
duplicate effects after retries, concurrent orders or recovery elsewhere
in the full application. Repeating a small, fully enumerated catalogue
varies order and timing, with no additional fault coverage. These data
cannot support a general reliability or ranking claim.
