# Online Boutique protocol v1

Frozen before evaluation for issue #16. Use GoogleCloudPlatform/microservices-demo
v0.10.3 at cd1cb59f6fce3e2ccf08be7cea743e3784932d73. Only CurrencyService
and PaymentService run. Docker is unavailable on the measurement host.
Use their upstream gRPC handlers and locked dependencies, ephemeral IPv4
loopback ports, no profiler, exporter, external endpoints or real data.

One synthetic order reserves two fake items priced at EUR 2 and EUR 3.
GetSupportedCurrencies must include EUR. Convert each price to EUR and
require exact currency, units and zero nanos. Charge EUR 5 once with a
test Visa and require a nonempty transaction ID. On successful checkout
require one receipt, one order and exactly two units removed from stock.
On interrupted checkout require no committed order or stock change.
A lost payment reply is ambiguous. No assertion about a remote ledger
is possible. No retry. Discard the fixture and proxy state between trials.
Check a clean successful checkout before and after each policy block.

Record counts from one healthy checkout in first-seen RPC order.
Expose only this numeric vector to Go. For each method inject once at its
first invocation, either unavailable before forwarding or a delayed
successful reply (250 ms vs 150 ms client deadline). These six single
faults are the entire catalogue. Enumerate in observation order, unavailable
then delay. Shuffle uniformly using PCG for random. Stable-sort the same
shuffle by descending healthy frequency for ranked. Freeze all schedules
before any fault. Seeds 1 through 10, rotate policy order by seed.
Each policy spends six attempts including invalids. Report elapsed
wall time and attempt of first assertion failure or right censor at the
budget. Exclude controls and follow-up from search time. Classify only
the intended interruption as expected. Record unexpected transport errors
and missed injections as invalid. Abort on unhealthy controls. For each
violation replay once, then remove the sole fault once. Report costs
separately. No violation means neither follow-up applies.
