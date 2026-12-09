# Go

Used by: Breakpoint (primary).

## Toolchain
| Purpose | Tool | Setting |
|---|---|---|
| Compiler | Go version pinned by the `go` and `toolchain` lines in `go.mod` | modules only |
| Format | `gofmt -l .` must print nothing (plus `goimports`) | |
| Lint | `go vet ./...`, then `golangci-lint run` with `staticcheck`, `errcheck`, `gocyclo` (10), `funlen` (40), `revive` with the exported-comment rules disabled | no comments means no doc-comment rules |
| Tests | `go test -race ./...` | table-driven tests |
| Property and fuzz | native fuzzing (`func FuzzX`) and `pgregory.net/rapid` | parsers, minimizers, invariants |
| Vulnerabilities | `govulncheck ./...` | |
| Benchmarks | `go test -bench` with `benchstat` comparisons | |

`verify` runs gofmt, vet and test when `go.mod` exists. `go.sum` is committed and protected.

## Design idioms
- Layout: `cmd/<binary>/` for composition roots, `internal/` for everything else, packages named by responsibility, not by type.
- Small interfaces declared where they are consumed; accept interfaces, return concrete types.
- Pass `context.Context` as the first parameter of anything that does I/O or may block; respect cancellation and deadlines.
- Errors are values: wrap with `fmt.Errorf("...: %w", err)`, compare with `errors.Is`/`errors.As`, never ignore one.
- Concurrency: goroutines have an owner and a stop path; prefer channels for ownership transfer, mutexes for shared state; every goroutine is covered by `-race` tests.
- Inject clock and randomness (`math/rand/v2` with an explicit seeded source) for deterministic fault-injection replays.

## Avoid
Package-level mutable state, `init()` with side effects, `panic` for expected errors, naked goroutines, `interface{}`/`any` in APIs without need, `//nolint` (the guard flags it), comments. Build directives (`//go:build`, `//go:generate`) are allowed.

## Sources
Effective Go, Go Code Review Comments, Go module reference, docs for golangci-lint, rapid, govulncheck.
