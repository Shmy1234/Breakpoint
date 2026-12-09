package campaign

import (
	"slices"
	"testing"

	"breakpoint/internal/fault"
	"breakpoint/internal/invariant"
	"breakpoint/internal/scenario"
)

var fixture = Config{Seed: 1234, OrderCount: 8}

func TestRankedFindsViolationWithinBudget(t *testing.T) {
	search, err := RunSearch(fixture, Ranked, 5)
	if err != nil {
		t.Fatal(err)
	}
	if first := search.FirstViolation(); first < 1 || first > 5 {
		t.Errorf("first violation at experiment %d", first)
	}
	if len(search.Experiments) != 5 {
		t.Errorf("budget not honoured: %d", len(search.Experiments))
	}
}

func TestExhaustiveFindsAllThreeInvariantsWithFullBudget(t *testing.T) {
	search, err := RunSearch(fixture, Exhaustive, 100)
	if err != nil {
		t.Fatal(err)
	}
	if len(search.Experiments) != 20 {
		t.Fatalf("experiments %d", len(search.Experiments))
	}
	want := []string{invariant.NoDoubleCharge, invariant.PaidOrdersShip, invariant.StockNonNegative}
	got := search.Distinct()
	slices.Sort(got)
	slices.Sort(want)
	if !slices.Equal(got, want) {
		t.Errorf("distinct %v", got)
	}
}

func TestZeroBudgetRunsNothing(t *testing.T) {
	search, err := RunSearch(fixture, Ranked, 0)
	if err != nil || len(search.Experiments) != 0 || search.FirstViolation() != 0 {
		t.Errorf("unexpected %v %v", search, err)
	}
}

func TestSearchIsDeterministic(t *testing.T) {
	first, _ := RunSearch(fixture, Random, 6)
	second, _ := RunSearch(fixture, Random, 6)
	if len(first.Experiments) != len(second.Experiments) {
		t.Fatal("different lengths")
	}
	for i := range first.Experiments {
		if first.Experiments[i].Fault != second.Experiments[i].Fault {
			t.Errorf("experiment %d differs", i)
		}
	}
}

func TestDiscoverReportsReproducibleMinimalFailures(t *testing.T) {
	result, err := Discover(fixture, Ranked, 20)
	if err != nil {
		t.Fatal(err)
	}
	if len(result.Failures) != 3 {
		t.Fatalf("failures %d", len(result.Failures))
	}
	for _, failure := range result.Failures {
		if !Reproduces(failure.Minimal, failure.Invariant) {
			t.Errorf("%s does not reproduce", failure.Invariant)
		}
		if len(failure.Minimal.Orders) > len(failure.Original.Orders) || len(failure.Minimal.Orders) == 0 {
			t.Errorf("%s: orders %d of %d", failure.Invariant, len(failure.Minimal.Orders), len(failure.Original.Orders))
		}
		if failure.Command == "" || failure.Detail == "" {
			t.Errorf("%s: missing command or detail", failure.Invariant)
		}
	}
}

func TestMinimizeDropsIrrelevantFaultsAndOrders(t *testing.T) {
	plan, err := fault.ParsePlan("orders>notifications:crash,orders>payments:latency,orders>shipping:latency")
	if err != nil {
		t.Fatal(err)
	}
	original := scenario.Scenario{Seed: 9, Faults: plan, Orders: scenario.Generate(9, 8)}
	if !violates(original, invariant.NoDoubleCharge) {
		t.Fatal("original scenario must violate")
	}
	minimal := Minimize(original, invariant.NoDoubleCharge)
	if len(minimal.Faults) != 1 || minimal.Faults[0].String() != "orders>payments:latency" {
		t.Errorf("faults %v", minimal.Faults)
	}
	if len(minimal.Orders) != 1 {
		t.Errorf("orders %v", minimal.Orders)
	}
}

func TestReproducesRejectsNonViolatingScenario(t *testing.T) {
	if Reproduces(fixture.Baseline(), invariant.NoDoubleCharge) {
		t.Error("fault-free scenario must not reproduce a violation")
	}
}

func TestCompareReportsEveryStrategy(t *testing.T) {
	seeds := []uint64{1, 2, 3, 4, 5}
	stats, err := Compare(fixture, 5, seeds)
	if err != nil || len(stats) != 3 {
		t.Fatalf("stats %v %v", stats, err)
	}
	if stats[0].Strategy != Ranked || stats[0].Found != len(seeds) || stats[0].MeanToFirst > 5 {
		t.Errorf("ranked stats %+v", stats[0])
	}
	for _, s := range stats {
		if s.Seeds != len(seeds) || s.Found > s.Seeds {
			t.Errorf("bad stats %+v", s)
		}
	}
}
