# Offline report console notes

## Layout decision

Three visual treatments were compared for the offline report: a stacked dossier, an exhibit showcase, and an incident forensics console. The console layout was selected because it gives the service dependency graph primary horizontal space (~71% of the workbench on desktop) while placing the replay-verified violation inspector directly beside it for fast navigation into minimized cases.

## Color tokens and contrast

All colors are defined once as CSS custom properties in `internal/report/styles.go` for dark (`:root`), light (`:root[data-theme="light"]`), and print (`@media print`).

- Dark theme: 22 checked pairs; lowest normal-text contrast is 5.43:1, lowest UI/control contrast is 4.21:1.
- Light theme: 22 checked pairs; lowest normal-text contrast is 5.95:1, lowest UI/control contrast is 4.11:1.
- Print theme: 15 checked pairs; lowest text contrast is 6.77:1.

## Interaction contracts

- Theme: follows `prefers-color-scheme: light` automatically when `?theme=` is absent; clicking the theme button writes `?theme=light` or `?theme=dark` via `history.replaceState`.
- Graph highlight: selecting a service in `#service` (or clicking an SVG service node) toggles `.selected` on the matching node, incident edges, and rows in `#dependency-table`, and syncs `?service=`.
- Campaign filters: `#search`, `#fault-kind`, and `#violations-only` compose via logical AND, update `#filter-status` (`role="status"`), toggle `#filter-empty`, and sync `?q=`, `?kind=`, and `?violated=1`.
- Reproduction copy: copies the minimized `go run ./cmd/breakpoint replay ...` command and announces status; if clipboard access fails, focuses and selects the command text for manual copy.
