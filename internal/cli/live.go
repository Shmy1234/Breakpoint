package cli

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"breakpoint/internal/live"
)

func liveCommand(args []string, env Env) (int, error) {
	set := newFlagSet("live", env)
	orders := set.String("orders", "o1,o2,o3", "comma-separated order ids")
	crash := set.String("crash-after-charge", "", "order whose payments worker process exits after writing the charge")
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
	if len(result.Violations) > 0 {
		return exitViolated, nil
	}
	fmt.Fprintln(env.Out, "no invariant violated")
	return exitOK, nil
}
