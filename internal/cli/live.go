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
	orders := set.String("orders", "o1,o2,o3", "comma-separated order ids")
	crash := set.String("crash-after-charge", "", "order whose payments worker process exits after writing the charge")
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
	result, err := live.Run(live.Config{
		Orders:           ids,
		CrashAfterCharge: *crash,
		Ledger:           filepath.Join(dir, "ledger"),
		Spawn:            func(ledger string) []string { return []string{self, "payments-worker", ledger} },
	})
	if err != nil {
		return exitUsage, err
	}
	fmt.Fprintf(env.Out, "Live process replay orders=%d crash-after-charge=%q (real worker processes, owned demo only)\n", len(ids), *crash)
	fmt.Fprintf(env.Out, "  payments worker exits observed: %d\n", result.WorkerExits)
	for _, id := range ids {
		fmt.Fprintf(env.Out, "  %s ledger charges=%d\n", id, result.Charges[id])
	}
	for _, v := range result.Violations {
		fmt.Fprintf(env.Out, "VIOLATION %s\n", v)
	}
	if len(result.Violations) == 0 {
		fmt.Fprintln(env.Out, "no invariant violated")
		return exitOK, nil
	}
	cfg := live.Config{Orders: ids, CrashAfterCharge: *crash, Ledger: filepath.Join(dir, "minimize"), Spawn: func(ledger string) []string { return []string{self, "payments-worker", ledger} }}
	minimal, err := live.Minimize(cfg)
	if err != nil {
		return exitUsage, err
	}
	fmt.Fprintf(env.Out, "minimized to %d of %d orders (real worker processes)\n", len(minimal.Orders), len(ids))
	fmt.Fprintf(env.Out, "repro: %s\n", minimal.Command())
	if *reportPath != "" {
		evidence := report.LiveEvidence{Orders: len(ids), MinimalOrders: len(minimal.Orders), WorkerExits: minimal.Result.WorkerExits, Charges: minimal.Result.Charges[*crash], Order: *crash, Command: minimal.Command()}
		if err := writeLiveReport(*reportPath, evidence); err != nil {
			return exitUsage, err
		}
		fmt.Fprintln(env.Out, "Report:", *reportPath)
	}
	return exitViolated, nil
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
