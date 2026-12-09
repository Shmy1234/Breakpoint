package cli

import (
	"fmt"
	"io"

	"breakpoint/internal/campaign"
	"breakpoint/internal/invariant"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
)

func printDiscovery(out io.Writer, result campaign.Result) {
	search := result.Search
	fmt.Fprintln(out, "Breakpoint discover (all numbers simulated)")
	fmt.Fprintf(out, "strategy=%s seed=%d budget=%d orders=%d\n", search.Strategy, search.Config.Seed, search.Budget, search.Config.OrderCount)
	fmt.Fprintln(out, "Dependency graph from traces:")
	for _, edge := range search.Graph.Edges {
		fmt.Fprintf(out, "  %s>%s calls=%d failures=%d mutates=%t idempotent=%t\n", edge.Caller, edge.Callee, edge.Calls, edge.Failures, edge.Mutates, edge.Idempotent)
	}
	fmt.Fprintln(out, "Experiments:")
	for i, experiment := range search.Experiments {
		fmt.Fprintf(out, "  %2d %-34s %s\n", i+1, experiment.Fault, verdict(experiment))
	}
	printFailures(out, search, result.Failures)
}

func verdict(experiment campaign.Experiment) string {
	if !experiment.Violated() {
		return "ok"
	}
	names := invariant.Names(experiment.Violations)
	return fmt.Sprintf("VIOLATED %v", names)
}

func printFailures(out io.Writer, search campaign.Search, failures []campaign.Failure) {
	if first := search.FirstViolation(); first > 0 {
		fmt.Fprintf(out, "First violation at experiment %d (simulated)\n", first)
	} else {
		fmt.Fprintln(out, "No violation within the budget")
	}
	for _, failure := range failures {
		fmt.Fprintf(out, "Failure %s: %s\n", failure.Invariant, failure.Detail)
		fmt.Fprintf(out, "  minimized to %d faults and %d orders from %d orders (simulated)\n", len(failure.Minimal.Faults), len(failure.Minimal.Orders), len(failure.Original.Orders))
		fmt.Fprintf(out, "  repro: %s\n", failure.Command)
	}
}

func printReplay(out io.Writer, s scenario.Scenario, outcome shop.Outcome, violations []invariant.Violation) {
	fmt.Fprintf(out, "Replay seed=%d faults=%q orders=%d (simulated)\n", s.Seed, s.Faults.String(), len(s.Orders))
	for _, result := range outcome.Results {
		fmt.Fprintf(out, "  %s %s charges=%d shipped=%t\n", result.ID, result.Status, outcome.Charges[result.ID], outcome.Shipped[result.ID])
	}
	for _, sku := range shop.SortedSKUs(outcome.Stock) {
		fmt.Fprintf(out, "  stock %s=%d\n", sku, outcome.Stock[sku])
	}
	for _, v := range violations {
		fmt.Fprintf(out, "VIOLATION %s: %s\n", v.Invariant, v.Detail)
	}
	if len(violations) == 0 {
		fmt.Fprintln(out, "no invariant violated")
	}
}

func printComparison(out io.Writer, stats []campaign.Stats, budget int) {
	fmt.Fprintf(out, "Strategy comparison, budget=%d experiments (all numbers simulated; bundled app only)\n", budget)
	fmt.Fprintf(out, "%-12s %6s %6s %16s %14s\n", "strategy", "seeds", "found", "mean-to-first", "mean-distinct")
	for _, s := range stats {
		fmt.Fprintf(out, "%-12s %6d %6d %16.2f %14.2f\n", s.Strategy, s.Seeds, s.Found, s.MeanToFirst, s.MeanDistinct)
	}
}
