# Breakpoint progress

## Current state, 14 December 2026

- The Next.js 16 site in `site/` is on `main` (PR #14). Branch `design/motion-pass` holds the phase 3 review and motion pass.
- Fixed: the guest reset transaction now runs on transaction-capable postgres-js connections on Neon, and theme state hydrates from stable server snapshots, which removes React hydration error #418 on the dashboard.
- Added: a fault reduction hero figure from the seed 1234 run with a scan sweep, metric count-ups, staggered card entrances, dependency graph edges drawing in, scroll reveal of scenarios, accent gradients, glass and grain. All motion respects `prefers-reduced-motion`.
- Local gate on 14 December 2026: site lint, typecheck, 11 Vitest tests and production build pass. A Playwright crawl of every app route in dark and light at 1440 and 390 px shows no console errors and no horizontal overflow. Go steps of `./verify` need CI because Go is not installed locally.

## Next

- Supply production Neon/OpenAI/OAuth secrets at deploy time.
