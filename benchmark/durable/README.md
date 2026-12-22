# Durable checkout on loopback

This is a synthetic local adapter. It does not exercise Online Boutique,
a payment provider or a shared service. The [original benchmark](../README.md)
and its six upstream faults are separate. Read the [protocol](PROTOCOL.md)
before interpreting [raw observations](measured.json).

## Run from the repository root

Use Go 1.23+, Node 26.13.1 as measured (built-in node:sqlite), and Git
Bash on Windows. No npm install, credentials or remote targets. On Unix
drop the .exe suffix from the build command.

```sh
mkdir -p artifacts
go build -o artifacts/breakpoint.exe ./cmd/breakpoint
artifacts/breakpoint.exe schedule -counts '[2,1,1]' -seed 1
node --test benchmark/durable/*.test.mjs
node benchmark/durable/cli.mjs check benchmark/durable/measured.json
node benchmark/durable/cli.mjs run
node benchmark/durable/cli.mjs check artifacts/durable.json
node benchmark/durable/cli.mjs replay diagnostic 3
node benchmark/durable/cli.mjs replay protected 3
```

The run overwrites only artifacts/durable.json after checking the new
report. Replay takes a mode and one ID. It prints the original, a fresh
repeat and a no-fault control. Exit zero means the evidence was consistent,
including a repeatable diagnostic failure. Inspect status and minimal.
Check verifies an unkeyed SHA-256 digest for accidental changes and
recomputes classifications, schedules, follow-ups and timings. The
digest cannot authenticate the producer or rule out fabricated data.

## How to read a trial

The client POSTs two quotes, a charge and fulfillment to a disposable
HTTP worker. Only the first quote is targeted. Each uses cart-19.
Even IDs return 503 before the operation. Odd IDs destroy the response
socket after the operation. The worker records fault ID and one-based
invocation on disk. A reset on a different call or without this record
cannot establish a discovery. No arbitrary network destination is accepted.

| IDs | Operation | Expected state after rejection / loss |
| --- | --- | --- |
| 0, 1 | Quote | Empty / empty |
| 2, 3 | Charge | Empty / charged only |
| 4, 5 | Fulfill | Charged only / complete |

The parent terminates the worker and waits for exit, then independently
opens the file read-only. It repeats this after resubmission to a fresh
worker. Payments contain key and cents, orders contain key and units,
and stock lists remaining inventory. Each trial starts in a unique
temporary directory. A committed order suppresses later charges in
both modes. Only protected mode gives payment keys a unique index.
Fulfillment inserts the order and decrements inventory together in a
transaction. A separate protected recovery holds the first charge
request until a second arrives, then executes both on the worker's
single event loop and submits one more duplicate. This exercises
overlapping clients, with serialized database writes.

This follows the caller-supplied request identity described in
[AWS Builders' Library](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
[SQLite atomic commit](https://www.sqlite.org/atomiccommit.html) applies
within each transaction. The gap between payment and fulfillment remains
observable. Breakpoint's existing live crash replay and Go frequency
scheduler are local precedents. Here the scheduler sees only healthy
counts and a seed. The full reference is measured separately once per
mode. Policies use the same partial budget even though the CLI key for
systematic order is exhaustive. A miss counts each reference failure
absent per block, so one block can contribute multiple misses.

## Measured results

Windows amd64, Node 26.13.1, Go 1.27.5. Protocol and observer regression
frozen in 2b09a04. Each mode recorded 53 rejections and 43 socket losses
including the reference, with zero invalid attempts. Four healthy controls
passed including resubmission after restart. The protected race passed
with one 500-cent payment, one two-unit order and stock eight.

| Mode | Policy | Hits | Misses | Censored / blocks | Search s | Follow-up s |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Protected | Full | 0 | 0 | 1/1 | 27.356 | 0 |
| Protected | Ranked | 0 | 0 | 10/10 | 122.452 | 0 |
| Protected | Random | 0 | 0 | 10/10 | 135.404 | 0 |
| Protected | Systematic | 0 | 0 | 10/10 | 126.376 | 0 |
| Diagnostic | Full | 2 | 0 | 0/1 | 28.537 | 18.030 |
| Diagnostic | Ranked | 5 | 15 | 5/10 | 117.753 | 38.913 |
| Diagnostic | Random | 11 | 9 | 1/10 | 115.563 | 82.206 |
| Diagnostic | Systematic | 0 | 20 | 10/10 | 110.348 | 0 |

IDs 3 and 4 both left a payment without an order. Retry returned success
but created two payments totaling 1000 cents for one 500-cent order.
All 18 occurrences including reference hits repeated with identical
effects. All 18 removals passed. Each is minimal over this single-fault
catalogue only. A lost fulfillment reply (5) left a complete order,
so even the diagnostic retry avoided a second charge.

Each row aggregates whole blocks. Raw first.attempt and first.us give
one-based discovery and cumulative microseconds, or null when censored.
The clock includes process overhead and variable host load. Random
found more here because frequency ranking spends two slots on quotes
and the fixed prefix never reaches either failure. This is one small
deterministic catalogue and repeated seeds share schedules across modes.
There is no general ranking result. No hardware crash, independent
database writers, delayed replies, conflicting payloads or upstream
defects were tested. Current coverage uses missing replies. The
diagnostic omission is deliberate.
