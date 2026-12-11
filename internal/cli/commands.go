package cli

import (
	"fmt"
	"os"
	"path/filepath"

	"breakpoint/internal/campaign"
	"breakpoint/internal/fault"
	"breakpoint/internal/invariant"
	"breakpoint/internal/report"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
)

func discover(args []string, env Env) (int, error) {
	set := newFlagSet("discover", env)
	seed := set.Uint64("seed", seedDefault(env), "workload seed")
	orders := set.Int("orders", defaultOrderCount, "orders in the workload")
	strategyName := set.String("strategy", string(campaign.Ranked), "ranked, random or exhaustive")
	budget := set.Int("budget", defaultBudget, "maximum experiments")
	stopOnFirst := set.Bool("stop-on-first", false, "stop after the first experiment that violates an invariant")
	reportPath := set.String("report", "", "write a static HTML report to this path")
	if err := parseFlags(set, args); err != nil {
		return exitUsage, err
	}
	strategy, err := campaign.ParseStrategy(*strategyName)
	if err != nil {
		return exitUsage, err
	}
	result, err := campaign.Discover(campaign.Config{Seed: *seed, OrderCount: *orders, StopOnFirst: *stopOnFirst}, strategy, *budget)
	if err != nil {
		return exitUsage, err
	}
	printDiscovery(env.Out, result)
	if *reportPath != "" {
		if err := writeReport(*reportPath, result); err != nil {
			return exitUsage, err
		}
	}
	return exitOK, nil
}

func writeReport(path string, result campaign.Result) error {
	page, err := report.Render(result)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, page, 0o644)
}

type scenarioFlags struct {
	seed   *uint64
	faults *string
	orders *string
}

func bindScenarioFlags(name string, env Env) (scenarioFlags, func(args []string) (scenario.Scenario, error)) {
	set := newFlagSet(name, env)
	bound := scenarioFlags{
		seed:   set.Uint64("seed", seedDefault(env), "workload seed"),
		faults: set.String("faults", "", "comma separated caller>callee:kind"),
		orders: set.String("orders", "", "comma separated id:sku:qty"),
	}
	return bound, func(args []string) (scenario.Scenario, error) {
		if err := parseFlags(set, args); err != nil {
			return scenario.Scenario{}, err
		}
		plan, err := fault.ParsePlan(*bound.faults)
		if err != nil {
			return scenario.Scenario{}, err
		}
		parsed, err := scenario.ParseOrders(*bound.orders)
		if err != nil {
			return scenario.Scenario{}, err
		}
		return scenario.Scenario{Seed: *bound.seed, Faults: plan, Orders: parsed}, nil
	}
}

func replay(args []string, env Env) (int, error) {
	_, parse := bindScenarioFlags("replay", env)
	s, err := parse(args)
	if err != nil {
		return exitUsage, err
	}
	outcome, err := shop.Run(s)
	if err != nil {
		return exitUsage, err
	}
	violations := invariant.Check(outcome)
	printReplay(env.Out, s, outcome, violations)
	if len(violations) > 0 {
		return exitViolated, nil
	}
	return exitOK, nil
}

func minimizeCommand(args []string, env Env) (int, error) {
	_, parse := bindScenarioFlags("minimize", env)
	s, err := parse(args)
	if err != nil {
		return exitUsage, err
	}
	outcome, err := shop.Run(s)
	if err != nil {
		return exitUsage, err
	}
	names := invariant.Names(invariant.Check(outcome))
	if len(names) == 0 {
		fmt.Fprintln(env.Out, "no invariant violated; nothing to minimize")
		return exitOK, nil
	}
	minimal := campaign.Minimize(s, names[0])
	fmt.Fprintf(env.Out, "%s minimized to %d faults and %d orders (simulated)\n", names[0], len(minimal.Faults), len(minimal.Orders))
	fmt.Fprintln(env.Out, minimal.Command())
	return exitViolated, nil
}

func compare(args []string, env Env) (int, error) {
	set := newFlagSet("compare", env)
	orders := set.Int("orders", defaultOrderCount, "orders in the workload")
	budget := set.Int("budget", compareBudget, "experiments per strategy and seed")
	repeats := set.Int("repeats", compareRepeats, "seeds 1..repeats")
	if err := parseFlags(set, args); err != nil {
		return exitUsage, err
	}
	if *repeats < 1 || *repeats > 1000 {
		return exitUsage, fmt.Errorf("repeats must be 1..1000")
	}
	seeds := make([]uint64, *repeats)
	for i := range seeds {
		seeds[i] = uint64(i + 1)
	}
	stats, err := campaign.Compare(campaign.Config{OrderCount: *orders}, *budget, seeds)
	if err != nil {
		return exitUsage, err
	}
	printComparison(env.Out, stats, *budget)
	return exitOK, nil
}
