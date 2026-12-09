package campaign

import (
	"slices"
	"testing"

	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
	"breakpoint/internal/trace"
)

func baselineGraph(t *testing.T, seed uint64) trace.Graph {
	t.Helper()
	outcome, err := shop.Run(scenario.Scenario{Seed: seed, Orders: scenario.Generate(seed, 8)})
	if err != nil {
		t.Fatal(err)
	}
	return trace.BuildGraph(outcome.Spans)
}

func TestEveryStrategyCoversTheWholeCatalogueOnce(t *testing.T) {
	graph := baselineGraph(t, 1)
	want := len(shop.AppEdges()) * len(fault.Kinds())
	for _, strategy := range Strategies() {
		ordered := Order(strategy, graph, 1)
		if len(ordered) != want {
			t.Fatalf("%s: %d faults want %d", strategy, len(ordered), want)
		}
		seen := map[string]bool{}
		for _, f := range ordered {
			seen[f.String()] = true
		}
		if len(seen) != want {
			t.Errorf("%s: duplicates", strategy)
		}
	}
}

func TestRandomOrderDependsOnSeedOnly(t *testing.T) {
	graph := baselineGraph(t, 1)
	if !slices.Equal(Order(Random, graph, 4), Order(Random, graph, 4)) {
		t.Error("same seed differs")
	}
	if slices.Equal(Order(Random, graph, 4), Order(Random, graph, 5)) {
		t.Error("different seeds equal")
	}
}

func TestRankedPutsMutatingInvariantEdgesBeforeHarmlessOnes(t *testing.T) {
	ordered := Order(Ranked, baselineGraph(t, 1), 1)
	position := map[string]int{}
	for i, f := range ordered {
		position[f.String()] = i
	}
	if position["orders>payments:latency"] >= position["orders>notifications:latency"] {
		t.Error("payments must rank before notifications")
	}
	if position["orders>shipping:error"] >= position["payments>fraud:error"] {
		t.Error("shipping must rank before fraud")
	}
	if position["orders>payments:latency"] >= position["orders>payments:error"] {
		t.Error("response-lost kinds rank first on mutating edges")
	}
}

func TestFaultsInRankedOrderUseOnlyAppEdges(t *testing.T) {
	owned := map[fault.Edge]bool{}
	for _, edge := range shop.AppEdges() {
		owned[edge] = true
	}
	for _, f := range Order(Ranked, baselineGraph(t, 2), 2) {
		if !owned[f.Edge] {
			t.Errorf("fault %s outside reference app", f)
		}
	}
}

func TestParseStrategy(t *testing.T) {
	for _, strategy := range Strategies() {
		parsed, err := ParseStrategy(string(strategy))
		if err != nil || parsed != strategy {
			t.Errorf("parse %s: %v %v", strategy, parsed, err)
		}
	}
	if _, err := ParseStrategy("clever"); err == nil {
		t.Error("expected error")
	}
}
