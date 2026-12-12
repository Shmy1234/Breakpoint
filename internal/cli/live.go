package cli

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"breakpoint/internal/campaign"
	"breakpoint/internal/live"
	"breakpoint/internal/report"
)

func liveCommand(args []string, env Env) (int, error) {
	set := newFlagSet("live", env)
	recoverMode := set.Bool("recover", false, "deduplicate retries and verify replay on the same ledger")
	orders := set.String("orders", "o1,o2,o3", "comma-separated order ids")
	service := set.String("service", "payments", "bundled worker: payments or inventory")
	fault := set.String("fault", "", "crash or latency, applied to the selected worker process")
	target := set.String("target", "", "order whose request receives the fault")
	timeout := set.Duration("timeout", 0, "caller timeout for one worker reply (default 1s)")
	reportPath := set.String("report", "", "write the topology report with live evidence to this path")
	if err := parseFlags(set, args); err != nil {
		return exitUsage, err
	}
	self, err := os.Executable()
	if err != nil {
		return exitUsage, err
	}
	dir, err := os.MkdirTemp("", "breakpoint-live-")
	if err != nil {
		return exitUsage, err
	}
	defer os.RemoveAll(dir)
	ids := strings.Split(*orders, ",")
	cfg := live.Config{Recover: *recoverMode, Service: *service, Orders: ids, Fault: live.Kind(*fault), Target: *target, Timeout: *timeout, Spawn: func(ledger string) []string { return []string{self, *service + "-worker", ledger} }}
	cfg.Ledger = filepath.Join(dir, "ledger")
	result, err := live.Run(cfg)
	if err != nil {
		return exitUsage, err
	}
	printLive(env, cfg, result)
	if len(result.Violations) == 0 {
		if cfg.Recover {
			if (cfg.Fault == live.Crash && result.WorkerExits != 1) || (cfg.Fault == live.Latency && result.Timeouts != 1) {
				return exitUsage, fmt.Errorf("expected fault was not observed")
			}
			fmt.Fprintln(env.Out, "recovery verified: same ledger unchanged after replay")
		}
		fmt.Fprintln(env.Out, "no invariant violated")
		return exitOK, nil
	}
	if cfg.Recover {
		return exitViolated, nil
	}
	cfg.Ledger = filepath.Join(dir, "minimize")
	minimal, err := live.Minimize(cfg)
	if err != nil {
		return exitUsage, err
	}
	fmt.Fprintf(env.Out, "minimized to %d of %d orders (real worker processes)\n", len(minimal.Orders), len(ids))
	fmt.Fprintf(env.Out, "repro: %s\n", minimal.Command())
	if *reportPath != "" {
		evidence := report.LiveEvidence{Service: *service, Fault: *fault, Orders: len(ids), MinimalOrders: len(minimal.Orders), WorkerExits: minimal.Result.WorkerExits, Timeouts: minimal.Result.Timeouts, Entries: minimal.Result.Entries[*target], Order: *target, Command: minimal.Command()}
		if err := writeLiveReport(*reportPath, evidence); err != nil {
			return exitUsage, err
		}
		fmt.Fprintln(env.Out, "Report:", *reportPath)
	}
	return exitViolated, nil
}

func printLive(env Env, cfg live.Config, result live.Result) {
	fmt.Fprintf(env.Out, "Live process replay orders=%d fault=%q target=%q (real worker processes, owned demo only)\n", len(cfg.Orders), cfg.Fault, cfg.Target)
	fmt.Fprintf(env.Out, "  %s worker exits observed: %d, timeouts observed: %d\n", cfg.Service, result.WorkerExits, result.Timeouts)
	for _, id := range cfg.Orders {
		if cfg.Service == "inventory" {
			fmt.Fprintf(env.Out, "  %s ledger reservations=%d stock=%d\n", id, result.Entries[id], 1-result.Entries[id])
			continue
		}
		fmt.Fprintf(env.Out, "  %s ledger charges=%d\n", id, result.Entries[id])
	}
	for _, v := range result.Violations {
		fmt.Fprintf(env.Out, "VIOLATION %s\n", v)
	}
}

func writeLiveReport(path string, evidence report.LiveEvidence) error {
	result, err := campaign.Discover(campaign.Config{Seed: defaultSeed, OrderCount: defaultOrderCount}, campaign.Ranked, defaultBudget)
	if err != nil {
		return err
	}
	page, err := report.RenderLive(result, evidence)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, page, 0o644)
}
