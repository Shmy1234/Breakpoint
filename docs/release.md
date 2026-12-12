# Breakpoint local release

Breakpoint is a portable command-line tool. It writes a static HTML topology report that you open from disk. It needs no server, account, network, GPU or paid service, and it runs only against its own bundled reference app.

## Run
1. Unzip the archive and open a terminal in the unzipped folder. Use `./breakpoint` on Linux or macOS and `.\breakpoint.exe` in PowerShell.
2. Simulated discovery and topology report: `breakpoint discover -seed 1234 -report report.html`. The output and report are labelled simulated.
3. Minimize and replay a simulated case: run any printed `repro:` line, for example `breakpoint replay ...`. Exit code 1 confirms the violation.
4. Run a bundled worker with a fault.
   - Crash after charge: `breakpoint live -orders o1,o2,o3 -fault crash -target o2 -report live.html`
   - Reply after the caller timeout: `breakpoint live -orders o1,o2,o3 -fault latency -target o2 -timeout 500ms -report live.html`
   - Inventory reservation: `breakpoint live -service inventory -orders o1,o2,o3 -fault crash -target o2 -report inventory.html`

   Each failure prints a minimized `repro:` line. Open the report to see the selected edge and measured evidence beside the simulated campaign. Inventory starts with one unit per order. Each ledger entry reserves one unit, so a duplicate leaves stock at -1.
5. Run `breakpoint live -service inventory -orders o2` without injection. A fresh ledger should show one reservation, zero stock and exit 0. This control does not repair a previous run.

## Exit codes
- 0: no invariant violated
- 1: an invariant was violated (expected for fault runs)
- 2: usage or input error, for example an unknown fault, an order id that is not in the workload, or a bad flag

## Limits
- Live faults are crash and latency on payments (default) or inventory. Partition and other edges stay simulated.
- Use unique order IDs of 1 to 128 ASCII letters, digits, underscores, dots or hyphens, starting with a letter, digit or underscore. Timeout accepts 1ms through 1m or zero for the 1s default. Allow time for local disk sync.
- Fault injection is limited to the bundled demo. Do not point it at other systems.

## Verify the download
Compare `sha256sum -c SHA256SUMS` (or `Get-FileHash`) with the published `SHA256SUMS` file before unzipping.

License: Apache-2.0, see LICENSE.

## Verify recovery

Run the printed live repro command again with `-recover` appended. The bundled worker records each order once and reloads recorded IDs after a crash or timeout. A fresh worker then replays all orders without a fault and checks that the same ledger stays byte-for-byte unchanged. Exit 0 indicates success. Omit the flag to reproduce the original duplicate.

Each CLI invocation owns one temporary ledger. This tests single-writer retry safety within that invocation. It does not repair previous duplicates or persist data across commands.
