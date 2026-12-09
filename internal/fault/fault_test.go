package fault

import "testing"

func TestParseRoundTrip(t *testing.T) {
	cases := []string{"orders>payments:latency", "orders>shipping:partition", "a>b:crash", "a>b:error"}
	for _, text := range cases {
		parsed, err := Parse(text)
		if err != nil {
			t.Fatalf("parse %q: %v", text, err)
		}
		if parsed.String() != text {
			t.Errorf("round trip %q gave %q", text, parsed.String())
		}
	}
}

func TestParseRejectsMalformed(t *testing.T) {
	cases := []string{"", "orders>payments", "orders:latency", ">b:latency", "a>:latency", "a>b:slow"}
	for _, text := range cases {
		if _, err := Parse(text); err == nil {
			t.Errorf("expected error for %q", text)
		}
	}
}

func TestPlanRoundTripAndLookup(t *testing.T) {
	plan, err := ParsePlan("a>b:latency,c>d:error")
	if err != nil {
		t.Fatal(err)
	}
	if plan.String() != "a>b:latency,c>d:error" {
		t.Errorf("plan string %q", plan.String())
	}
	kind, found := plan.Lookup(Edge{Caller: "c", Callee: "d"})
	if !found || kind != Error {
		t.Errorf("lookup gave %q %v", kind, found)
	}
	if _, found := plan.Lookup(Edge{Caller: "x", Callee: "y"}); found {
		t.Error("lookup should miss")
	}
}

func TestEmptyPlan(t *testing.T) {
	plan, err := ParsePlan("")
	if err != nil || len(plan) != 0 {
		t.Fatalf("empty plan: %v %v", plan, err)
	}
}

func TestCatalogueCoversEveryEdgeAndKind(t *testing.T) {
	edges := []Edge{{Caller: "a", Callee: "b"}, {Caller: "a", Callee: "c"}}
	faults := Catalogue(edges)
	if len(faults) != len(edges)*len(Kinds()) {
		t.Fatalf("got %d faults", len(faults))
	}
	seen := map[string]bool{}
	for _, f := range faults {
		seen[f.String()] = true
	}
	if len(seen) != len(faults) {
		t.Error("duplicate faults in catalogue")
	}
}
