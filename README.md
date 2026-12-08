# Breakpoint

Dependency-aware reliability testing: a fault-discovery tool that uses service traces to choose which failures to inject, then reduces any failure it finds to a minimal reproducible case.

## Problem

Random chaos experiments can spend much of their budget on redundant faults while missing the combinations of failures that actually violate important business invariants.

## Target Audience

Platform engineers, SRE teams, backend developers and infrastructure teams.

## Proposed Solution

Ingest distributed traces to build a service dependency graph. Use that graph to prioritize fault experiments (timeouts, restarts, delayed and duplicate responses), check user-defined business invariants and shrink any failing scenario to a minimal reproduction.

## Core Technical Contribution

Go-based trace processing, coverage-guided and adaptive fault selection, a business-invariant checker and a delta-debugging minimizer. All of it runs against a small reference application that the project owns.

## Planned Technology

- **Required core:** Go, OpenTelemetry traces, a small multi-process or Docker reference application in an online environment, GitHub Actions.
- **Optional extensions:** Kubernetes (kind or k3d) only after privilege support is verified; a full microservice demo.

Faults are only ever injected into owned or authorized test environments.

## Research Direction

Budgeted, dependency-aware fault discovery for distributed applications: does it find more distinct reliability bugs than existing approaches at equal budget? Planned baselines are random fault injection, uniform pairwise fault selection, Chaos Mesh-based testing and Filibuster.

## Development Status

**Planning.** No implementation exists yet.

## Roadmap

1. Reference application and trace ingestion.
2. Dependency graph and invariant definitions.
3. Fault-experiment runner with random and pairwise baselines.
4. Dependency-aware prioritization and failure minimization.
5. CI reliability gate.
6. Evaluation and report.

## Portfolio

[sahilregonda.com/breakpoint](https://sahilregonda.com/breakpoint) (planned; this page does not exist yet).
