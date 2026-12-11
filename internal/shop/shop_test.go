package shop

import (
	"reflect"
	"testing"

	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
)

func mustPlan(t *testing.T, text string) fault.Plan {
	t.Helper()
	plan, err := fault.ParsePlan(text)
	if err != nil {
		t.Fatal(err)
	}
	return plan
}

func mustRun(t *testing.T, s scenario.Scenario) Outcome {
	t.Helper()
	outcome, err := Run(s)
	if err != nil {
		t.Fatal(err)
	}
	return outcome
}

func singleOrder(sku string, qty int) []scenario.Order {
	return []scenario.Order{{ID: "o1", SKU: sku, Qty: qty}}
}

func TestRunWithoutFaultsCompletesOrdersOnce(t *testing.T) {
	outcome := mustRun(t, scenario.Scenario{Seed: 1, Orders: singleOrder("widget", 2)})
	if outcome.Results[0].Status != StatusCompleted {
		t.Fatalf("status %s", outcome.Results[0].Status)
	}
	if outcome.Charges["o1"] != 1 || !outcome.Shipped["o1"] || outcome.Stock["widget"] != 1 {
		t.Errorf("unexpected outcome %+v", outcome)
	}
}

func TestRunIsDeterministic(t *testing.T) {
	s := scenario.Scenario{Seed: 5, Faults: mustPlan(t, "orders>payments:latency"), Orders: scenario.Generate(5, 8)}
	if !reflect.DeepEqual(mustRun(t, s), mustRun(t, s)) {
		t.Error("two runs of the same scenario differ")
	}
}

func TestPaymentLatencyChargesTwice(t *testing.T) {
	s := scenario.Scenario{Faults: mustPlan(t, "orders>payments:latency"), Orders: singleOrder("widget", 1)}
	outcome := mustRun(t, s)
	if outcome.Charges["o1"] != 2 {
		t.Errorf("charges %d", outcome.Charges["o1"])
	}
}

func TestPaymentCrashChargesWithoutShipping(t *testing.T) {
	s := scenario.Scenario{Faults: mustPlan(t, "orders>payments:crash"), Orders: singleOrder("widget", 1)}
	outcome := mustRun(t, s)
	if outcome.Charges["o1"] != 1 || outcome.Shipped["o1"] {
		t.Errorf("outcome %+v", outcome)
	}
}

func TestShippingErrorLeavesPaidOrderUnshipped(t *testing.T) {
	s := scenario.Scenario{Faults: mustPlan(t, "orders>shipping:error"), Orders: singleOrder("widget", 1)}
	outcome := mustRun(t, s)
	if outcome.Charges["o1"] != 1 || outcome.Shipped["o1"] || outcome.Results[0].Status != StatusFailed {
		t.Errorf("outcome %+v", outcome)
	}
}

func TestInventoryLatencyDrivesStockNegative(t *testing.T) {
	s := scenario.Scenario{Faults: mustPlan(t, "orders>inventory:latency"), Orders: singleOrder("gizmo", 2)}
	outcome := mustRun(t, s)
	if outcome.Stock["gizmo"] >= 0 {
		t.Errorf("stock %d", outcome.Stock["gizmo"])
	}
}

func TestHarmlessFaultsKeepOrdersCorrect(t *testing.T) {
	for _, text := range []string{"orders>notifications:crash", "orders>inventory:error", "payments>fraud:partition"} {
		s := scenario.Scenario{Faults: mustPlan(t, text), Orders: singleOrder("widget", 1)}
		outcome := mustRun(t, s)
		if outcome.Charges["o1"] > 1 {
			t.Errorf("%s: double charge", text)
		}
		if outcome.Charges["o1"] == 1 && !outcome.Shipped["o1"] {
			t.Errorf("%s: paid but not shipped", text)
		}
	}
}

func TestOutOfStockOrderIsRejectedNotFailed(t *testing.T) {
	outcome := mustRun(t, scenario.Scenario{Orders: singleOrder("gizmo", 4)})
	if outcome.Results[0].Status != StatusRejected || outcome.Charges["o1"] != 0 {
		t.Errorf("outcome %+v", outcome)
	}
}

func TestFaultsOutsideReferenceAppAreRefused(t *testing.T) {
	for _, text := range []string{"client>orders:error", "orders>database:crash", "billing>payments:latency"} {
		if _, err := Run(scenario.Scenario{Faults: mustPlan(t, text), Orders: singleOrder("widget", 1)}); err == nil {
			t.Errorf("%s should be refused", text)
		}
	}
}

func TestRunRejectsInvalidOrdersBeforeExecuting(t *testing.T) {
	tests := [][]scenario.Order{
		singleOrder("widget", -1),
		singleOrder("", 1),
		{{ID: "", SKU: "widget", Qty: 1}},
		{{ID: "o,1", SKU: "widget", Qty: 1}},
		append(singleOrder("widget", 1), singleOrder("gadget", 1)...),
	}
	for _, orders := range tests {
		outcome, err := Run(scenario.Scenario{Orders: orders})
		if err == nil || len(outcome.Spans) != 0 {
			t.Errorf("invalid orders executed: %v, %v", orders, err)
		}
	}
}

func TestSpansFormDependencyTreePerOrder(t *testing.T) {
	outcome := mustRun(t, scenario.Scenario{Orders: scenario.Generate(2, 3)})
	roots := 0
	for _, span := range outcome.Spans {
		if span.ParentID == "" {
			roots++
		}
		if span.TraceID == "" || span.SpanID == "" || span.DurationNanos <= 0 {
			t.Errorf("incomplete span %+v", span)
		}
	}
	if roots != 3 {
		t.Errorf("roots %d", roots)
	}
}
