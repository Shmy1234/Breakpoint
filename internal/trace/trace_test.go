package trace

import (
	"slices"
	"testing"

	"breakpoint/internal/fault"
)

func sampleSpans() []Span {
	return []Span{
		{Caller: "client", Callee: "orders", Mutates: true, Status: StatusOK},
		{Caller: "orders", Callee: "payments", Mutates: true, Status: StatusOK},
		{Caller: "orders", Callee: "payments", Mutates: true, Status: StatusTimeout},
		{Caller: "orders", Callee: "inventory", Mutates: false, Idempotent: true, Status: StatusOK},
		{Caller: "orders", Callee: "shipping", Mutates: true, Idempotent: true, Status: StatusOK},
	}
}

func findEdge(t *testing.T, graph Graph, caller, callee string) EdgeStat {
	t.Helper()
	for _, stat := range graph.Edges {
		if stat.Caller == caller && stat.Callee == callee {
			return stat
		}
	}
	t.Fatalf("edge %s>%s missing", caller, callee)
	return EdgeStat{}
}

func TestBuildGraphCountsCallsAndFailures(t *testing.T) {
	graph := BuildGraph(sampleSpans())
	payments := findEdge(t, graph, "orders", "payments")
	if payments.Calls != 2 || payments.Failures != 1 {
		t.Errorf("payments stat %+v", payments)
	}
	if !payments.Mutates || payments.Idempotent {
		t.Errorf("payments flags %+v", payments)
	}
	if !findEdge(t, graph, "orders", "shipping").Idempotent {
		t.Error("shipping should be idempotent")
	}
	if findEdge(t, graph, "orders", "inventory").Mutates {
		t.Error("inventory read should not mutate")
	}
}

func TestBuildGraphServicesAndOrdering(t *testing.T) {
	graph := BuildGraph(sampleSpans())
	want := []string{"client", "inventory", "orders", "payments", "shipping"}
	if !slices.Equal(graph.Services, want) {
		t.Errorf("services %v", graph.Services)
	}
	if graph.Edges[0].Caller != "client" {
		t.Errorf("edges not sorted: %v", graph.Edges)
	}
}

func TestInternalEdgesSkipEntry(t *testing.T) {
	edges := BuildGraph(sampleSpans()).InternalEdges("client")
	if len(edges) != 3 {
		t.Fatalf("got %v", edges)
	}
	if slices.Contains(edges, fault.Edge{Caller: "client", Callee: "orders"}) {
		t.Error("entry edge must be excluded")
	}
}
