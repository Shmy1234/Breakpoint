# Breakpoint: context
## Delivery contract
- Web + CLI. Open directly in the working tool. No marketing homepage.
- Release scenario: Minimize a deterministic failure in the owned demo, replay through CLI and topology view.
- Use this repository's own ignored .env. Keep the CPU fixture runnable without paid services.
- Verify failure handling, clean install, packaging and online CPU execution. Record commands and gaps in PROGRESS.md.
## Purpose
Random fault testing can repeat low-value experiments and miss failures that violate business invariants. Breakpoint helps platform engineers, SREs and backend developers select faults from dependency traces and minimize failures into reproducible cases.
## Required release
- Go trace-driven fault discovery against a small authorized reference application.
- Online execution using Docker or real application processes.
- Business invariant checks.
- Minimized, reproducible failing scenarios.
## Optional extensions
- Optional: Kubernetes, kind or k3d after privilege and support verification.
- Optional: a full microservice demonstration.
- Optional: Kubernetes controller, reliability dashboard and broader fault scheduling.
## Out of scope
- Fault injection into unowned or unauthorized environments.
- Mandatory Kubernetes, privileged containers or multi-cluster infrastructure.
- Claiming simulated timeouts prove actual network-fault integration.
- Guaranteed increases in discovered bugs.
## Stack
- Go for trace processing, dependency graphs, fault selection and minimization.
- OpenTelemetry for application traces and dependency evidence.
- Docker or ordinary processes for the authorized reference application.
- Optional technologies: Kubernetes/controller-runtime for cluster orchestration.
- Optional technologies: Prometheus/Grafana for reliability metrics and dashboards.
## Engineering constraints
- Provide online CPU development, installation, tests, benchmarks, packaging and demonstration.
- Start with the unverified planning envelope of 2 vCPUs, 4 GB RAM and 10 GB storage.
- Use GitHub Actions for builds, tests, benchmark smoke tests and release packaging.
- Use seeded fault selection, virtual clocks and networks, plus small real-process tests.
- Bound fault scope and automatically clean up experiments.
- Verify runner privileges; keep a multi-process route when containers are unsupported.
- Use unrestricted traces or fixtures and require no incremental spend.
## Evidence rules
- Separate trace-derived hypotheses, injected simulated faults and actual process failures.
- Report distinct bugs, experiment budgets, minimized cases and tracing overhead.
- Compare random and dependency-aware selection under equivalent budgets.
- Record repeats, variation and shared-host limitations.
- Existing implementation. Verify from a clean install before any release claim.
## Key risks
- Docker/Kubernetes privileges in online runners are unverified.
- Incomplete traces or weak invariants can hide important failures.
## Open questions for the owner
- Which owned reference application and business invariants should be used?
- Which online environment supports Docker, or the multi-process fallback, at no mandatory cost?
- Should Kubernetes work remain deferred until the core fault workflow is validated?

## Live process replay
- `breakpoint live` reproduces no-double-charge with a real payments worker process exit. It is owned-demo only. See docs/upstream-audit.md.
- `breakpoint live ... -report` minimizes the real-process case with ddmin and renders it on the orders>payments edge of the topology report.
- Live faults: crash and latency on the payments worker (`-fault`, `-target`). The portable release comes from `scripts/release.sh`, with instructions in `docs/release.md`.
