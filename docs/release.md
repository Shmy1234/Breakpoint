# Breakpoint local release

Breakpoint is a portable command-line tool. It writes a static HTML topology report that you open from disk. It needs no server, account, network, GPU or paid service, and it runs only against its own bundled reference app.

## Run
1. Unzip the archive and open a terminal in the unzipped folder.
2. Simulated discovery and topology report: `breakpoint discover -seed 1234 -report report.html`. The output and report are labelled simulated.
3. Minimize and replay a simulated case: run any printed `repro:` line, for example `breakpoint replay ...`. Exit code 1 confirms the violation.
4. Real-process replay on the bundled payments worker:
   - Crash after charge: `breakpoint live -orders o1,o2,o3 -fault crash -target o2 -report live.html`
   - Reply after the caller timeout: `breakpoint live -orders o1,o2,o3 -fault latency -target o2 -timeout 500ms -report live.html`
   Each command minimizes the case and prints a `repro:` line. Open `live.html` to see the orders → payments edge marked in the topology.

## Exit codes
- 0: no invariant violated
- 1: an invariant was violated (expected for fault runs)
- 2: usage or input error, for example an unknown fault, an order id that is not in the workload, or a bad flag

## Limits
- Live faults are crash and latency on the payments worker only. Partition and other edges stay simulated.
- Fault injection is limited to the bundled demo. Do not point it at other systems.

## Verify the download
Compare `sha256sum -c SHA256SUMS` (or `Get-FileHash`) with the published `SHA256SUMS` file before unzipping.

License: Apache-2.0, see LICENSE.
