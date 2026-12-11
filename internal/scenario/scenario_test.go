package scenario

import (
	"slices"
	"strings"
	"testing"

	"breakpoint/internal/fault"
)

func TestGenerateIsDeterministicPerSeed(t *testing.T) {
	first := Generate(1234, 8)
	second := Generate(1234, 8)
	if !slices.Equal(first, second) {
		t.Error("same seed gave different orders")
	}
	if slices.Equal(first, Generate(1235, 8)) {
		t.Error("different seeds gave identical orders")
	}
}

func TestGenerateProducesValidOrders(t *testing.T) {
	orders := Generate(7, 50)
	if len(orders) != 50 {
		t.Fatalf("got %d orders", len(orders))
	}
	ids := map[string]bool{}
	for _, order := range orders {
		if order.Qty < 1 || order.Qty > 2 || !slices.Contains(skus, order.SKU) {
			t.Errorf("invalid order %+v", order)
		}
		ids[order.ID] = true
	}
	if len(ids) != 50 {
		t.Error("order ids not unique")
	}
}

func TestOrdersRoundTrip(t *testing.T) {
	orders := Generate(3, 5)
	parsed, err := ParseOrders(OrdersString(orders))
	if err != nil || !slices.Equal(parsed, orders) {
		t.Fatalf("round trip failed: %v %v", parsed, err)
	}
}

func TestParseOrdersRejectsMalformed(t *testing.T) {
	for _, text := range []string{"o1:widget", "o1:widget:x", "o1:widget:0", "o1:widget:1:2", ":widget:1", "o1: :1", "o1:widget:1,o1:gadget:2"} {
		if _, err := ParseOrders(text); err == nil {
			t.Errorf("expected error for %q", text)
		}
	}
}

func TestCommandContainsEverythingNeededToReplay(t *testing.T) {
	plan, err := fault.ParsePlan("orders>payments:latency")
	if err != nil {
		t.Fatal(err)
	}
	command := Scenario{Seed: 9, Faults: plan, Orders: []Order{{ID: "o1", SKU: "widget", Qty: 2}}}.Command()
	want := "breakpoint replay -seed 9 -faults 'orders>payments:latency' -orders o1:widget:2"
	if command != want {
		t.Errorf("got %q want %q", command, want)
	}
	if strings.Contains(Scenario{Seed: 1}.Command(), "-faults") {
		t.Error("empty plan should omit -faults")
	}
}

func TestCommandQuotesComplexReplayOrders(t *testing.T) {
	order := Order{ID: "o'ne $id", SKU: "widget", Qty: 1}
	command := Scenario{Orders: []Order{order}}.Command()
	want := "breakpoint replay -seed 0 -orders 'o'\"'\"'ne $id:widget:1'"
	if command != want {
		t.Errorf("got %q want %q", command, want)
	}
}
