package invariant

import (
	"slices"
	"testing"

	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
)

func violationsFor(t *testing.T, faults string, orders []scenario.Order) []string {
	t.Helper()
	plan, err := fault.ParsePlan(faults)
	if err != nil {
		t.Fatal(err)
	}
	outcome, err := shop.Run(scenario.Scenario{Seed: 1, Faults: plan, Orders: orders})
	if err != nil {
		t.Fatal(err)
	}
	return Names(Check(outcome))
}

func TestFaultFreeRunsSatisfyEveryInvariant(t *testing.T) {
	for seed := uint64(1); seed <= 20; seed++ {
		outcome, err := shop.Run(scenario.Scenario{Seed: seed, Orders: scenario.Generate(seed, 8)})
		if err != nil {
			t.Fatal(err)
		}
		if violations := Check(outcome); len(violations) != 0 {
			t.Fatalf("seed %d: %v", seed, violations)
		}
	}
}

func TestEachInvariantHasATriggeringFault(t *testing.T) {
	cases := []struct {
		faults string
		order  scenario.Order
		want   string
	}{
		{"orders>payments:latency", scenario.Order{ID: "o1", SKU: "widget", Qty: 1}, NoDoubleCharge},
		{"orders>inventory:latency", scenario.Order{ID: "o1", SKU: "gizmo", Qty: 2}, StockNonNegative},
		{"orders>shipping:error", scenario.Order{ID: "o1", SKU: "widget", Qty: 1}, PaidOrdersShip},
		{"orders>shipping:partition", scenario.Order{ID: "o1", SKU: "widget", Qty: 1}, PaidOrdersShip},
		{"orders>payments:crash", scenario.Order{ID: "o1", SKU: "widget", Qty: 1}, PaidOrdersShip},
	}
	for _, c := range cases {
		names := violationsFor(t, c.faults, []scenario.Order{c.order})
		if !slices.Contains(names, c.want) {
			t.Errorf("%s: got %v want %s", c.faults, names, c.want)
		}
	}
}

func TestCheckReportsEachViolationWithDetail(t *testing.T) {
	outcome := shop.Outcome{
		Results: []shop.OrderResult{{ID: "o1"}, {ID: "o2"}},
		Charges: map[string]int{"o1": 2, "o2": 1},
		Shipped: map[string]bool{"o1": true},
		Stock:   map[string]int{"widget": -1, "gadget": 2},
	}
	violations := Check(outcome)
	if len(violations) != 3 {
		t.Fatalf("got %v", violations)
	}
	for _, v := range violations {
		if v.Detail == "" {
			t.Errorf("missing detail for %s", v.Invariant)
		}
	}
}

func TestNamesDeduplicates(t *testing.T) {
	names := Names([]Violation{{Invariant: "a"}, {Invariant: "a"}, {Invariant: "b"}})
	if !slices.Equal(names, []string{"a", "b"}) {
		t.Errorf("got %v", names)
	}
}
