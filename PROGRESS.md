# Breakpoint progress

## Current state, 13 December 2026

- Built the Next.js 16 App Router site in `site/` on branch `redesign/site` (draft PR #14), replacing the static report with Better Auth, a Drive-like run library, Fault discovery, Incident timeline, Scenarios, Reports, the Breakpoint Incident Copilot, PWA support, and rain/storm-front scenery.
- Generated 6 engine-native runs in `site/data/runs/` directly from `go run ./cmd/breakpoint demo` and added Drizzle + Postgres seeding (`site/scripts/seed-runs.ts`) plus `.github/workflows/site.yml`.
- Addressed all 7 Sol 6.1 review findings: atomic conditional upserts for AI and IP rate limits, engine-native run evidence, Turnstile client+server wiring, cross-workspace and folder-cycle validation, fail-closed transactional guest reset, auth rate limiting, and expanded E2E/axe coverage.
- Local gate passed: `./verify --fast`, `guard.py docs hygiene diff commits`, `site/` lint, TypeScript strict, 10 Vitest unit tests, 3 Playwright E2E + axe suites on production build (0 serious violations), and Lighthouse on `/` (performance 100, accessibility 100).

## Next

- Await owner batch review of hero copy and screenshots (`site/docs/screenshots/`), add the `protected-change` label, and supply production Neon/OpenAI/OAuth secrets at deploy time.
