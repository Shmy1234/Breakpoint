# 0001: Simulated in-process reference app for the base version

- Status: proposed
- Date: 2026-12-09

## Context
Docker and Kubernetes privileges on online runners are unverified. The base version needs a deterministic, fast workflow that runs from a clean checkout on 2 vCPUs.

## Decision
The reference checkout app runs in process with a virtual clock and injected faults. It emits spans shaped like OpenTelemetry spans (trace id, span id, parent, attributes, start, duration) as plain JSON-tagged structs. The standard library is the only dependency.

## Alternatives rejected
- Real processes with a fault proxy and the OpenTelemetry SDK: needs new dependencies and runner checks, planned for the first release.
- Docker Compose: privileges unverified.

## Consequences
All results are simulated and say nothing about real network-fault behaviour. The ranking heuristic is evaluated against bugs planted in the same fixture, so a ranked win is expected and is not evidence for real systems.

## Enforcement
Every printed number is labelled simulated; acceptance tests run through the in-process seam.
