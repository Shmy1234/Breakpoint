package invariant

import (
	"fmt"

	"breakpoint/internal/shop"
)

const (
	NoDoubleCharge   = "no-double-charge"
	StockNonNegative = "stock-never-negative"
	PaidOrdersShip   = "paid-orders-ship"
)

type Violation struct {
	Invariant string
	Detail    string
}

func StateOwners() []string {
	return []string{shop.Payments, shop.Inventory, shop.Shipping}
}

func Check(outcome shop.Outcome) []Violation {
	var violations []Violation
	violations = append(violations, doubleCharges(outcome)...)
	violations = append(violations, negativeStock(outcome)...)
	violations = append(violations, unshippedPaidOrders(outcome)...)
	return violations
}

func doubleCharges(outcome shop.Outcome) []Violation {
	var violations []Violation
	for _, result := range outcome.Results {
		if count := outcome.Charges[result.ID]; count > 1 {
			violations = append(violations, Violation{
				Invariant: NoDoubleCharge,
				Detail:    fmt.Sprintf("order %s charged %d times", result.ID, count),
			})
		}
	}
	return violations
}

func negativeStock(outcome shop.Outcome) []Violation {
	var violations []Violation
	for _, sku := range shop.SortedSKUs(outcome.Stock) {
		if level := outcome.Stock[sku]; level < 0 {
			violations = append(violations, Violation{
				Invariant: StockNonNegative,
				Detail:    fmt.Sprintf("stock of %s is %d", sku, level),
			})
		}
	}
	return violations
}

func unshippedPaidOrders(outcome shop.Outcome) []Violation {
	var violations []Violation
	for _, result := range outcome.Results {
		if outcome.Charges[result.ID] > 0 && !outcome.Shipped[result.ID] {
			violations = append(violations, Violation{
				Invariant: PaidOrdersShip,
				Detail:    fmt.Sprintf("order %s paid but not shipped", result.ID),
			})
		}
	}
	return violations
}

func Names(violations []Violation) []string {
	seen := map[string]bool{}
	var names []string
	for _, v := range violations {
		if !seen[v.Invariant] {
			seen[v.Invariant] = true
			names = append(names, v.Invariant)
		}
	}
	return names
}
