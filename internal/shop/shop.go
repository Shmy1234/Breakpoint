package shop

import (
	"fmt"
	"sort"

	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
	"breakpoint/internal/trace"
)

type OrderResult struct {
	ID     string
	Status string
}

type Outcome struct {
	Spans   []trace.Span
	Results []OrderResult
	Charges map[string]int
	Shipped map[string]bool
	Stock   map[string]int
}

func AppEdges() []fault.Edge {
	return []fault.Edge{
		{Caller: Orders, Callee: Inventory},
		{Caller: Orders, Callee: Payments},
		{Caller: Orders, Callee: Shipping},
		{Caller: Orders, Callee: Notifications},
		{Caller: Payments, Callee: Fraud},
	}
}

func validatePlan(plan fault.Plan) error {
	owned := map[fault.Edge]bool{}
	for _, edge := range AppEdges() {
		owned[edge] = true
	}
	seen := make(map[fault.Edge]bool, len(plan))
	for _, f := range plan {
		if !owned[f.Edge] {
			return fmt.Errorf("fault %s targets an edge outside the reference app", f)
		}
		if !f.Kind.Valid() {
			return fmt.Errorf("fault %s has an unknown kind", f)
		}
		if seen[f.Edge] {
			return fmt.Errorf("multiple faults target the same edge: %s>%s", f.Caller, f.Callee)
		}
		seen[f.Edge] = true
	}
	return nil
}

func Run(s scenario.Scenario) (Outcome, error) {
	if err := validatePlan(s.Faults); err != nil {
		return Outcome{}, err
	}
	if err := scenario.ValidateOrders(s.Orders); err != nil {
		return Outcome{}, err
	}
	w := newWorld(s.Faults)
	results := make([]OrderResult, len(s.Orders))
	for i, order := range s.Orders {
		results[i] = OrderResult{ID: order.ID, Status: w.placeOrder(i, order)}
	}
	return Outcome{Spans: w.spans, Results: results, Charges: w.charges, Shipped: w.shipped, Stock: w.stock}, nil
}

func SortedSKUs(stock map[string]int) []string {
	skus := make([]string, 0, len(stock))
	for sku := range stock {
		skus = append(skus, sku)
	}
	sort.Strings(skus)
	return skus
}
