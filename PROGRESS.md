# Breakpoint progress

## Current state, 13 December 2026

- Built the Next.js 16 App Router site in `site/` on branch `redesign/site`, replacing the static report with auth, a Drive-like run library, Fault discovery, Incident timeline, Scenarios, Reports, the Breakpoint Incident Copilot, PWA support, and rain/storm-front scenery.
- Generated 10 pre-computed runs in `site/data/runs/` directly from the real Go engine (`go run ./cmd/breakpoint`) and added Drizzle + Postgres seeding (`site/scripts/seed-runs.ts`).
- Local gate passed: `./verify --fast` (Go format, vet, tests), `site/` lint, TypeScript strict, 8 Vitest unit tests, 3 Playwright E2E + axe tests on a production build (0 serious violations), and Lighthouse on `/` (performance 91, accessibility 100).
- Desktop and phone dark/light screenshots are saved in `site/docs/screenshots/`.

## Next

- Complete the Sol 6.1 review on the draft PR, fix any findings, and await owner batch review of hero copy and screenshots before merge and v0.2.0 release.
