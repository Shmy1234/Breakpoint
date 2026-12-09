package trace

import (
	"sort"

	"breakpoint/internal/fault"
)

const (
	StatusOK      = "ok"
	StatusError   = "error"
	StatusTimeout = "timeout"
)

type Span struct {
	TraceID       string `json:"traceId"`
	SpanID        string `json:"spanId"`
	ParentID      string `json:"parentSpanId,omitempty"`
	Caller        string `json:"caller"`
	Callee        string `json:"callee"`
	Operation     string `json:"name"`
	StartNanos    int64  `json:"startTimeUnixNano"`
	DurationNanos int64  `json:"durationNano"`
	Mutates       bool   `json:"mutates"`
	Idempotent    bool   `json:"idempotent"`
	Status        string `json:"status"`
}

type EdgeStat struct {
	fault.Edge
	Calls      int
	Failures   int
	Mutates    bool
	Idempotent bool
}

type Graph struct {
	Services []string
	Edges    []EdgeStat
}

func BuildGraph(spans []Span) Graph {
	stats := map[fault.Edge]*EdgeStat{}
	services := map[string]bool{}
	for _, span := range spans {
		edge := fault.Edge{Caller: span.Caller, Callee: span.Callee}
		stat, known := stats[edge]
		if !known {
			stat = &EdgeStat{Edge: edge, Idempotent: true}
			stats[edge] = stat
		}
		recordSpan(stat, span)
		services[span.Caller] = true
		services[span.Callee] = true
	}
	return Graph{Services: sortedKeys(services), Edges: sortedEdges(stats)}
}

func recordSpan(stat *EdgeStat, span Span) {
	stat.Calls++
	if span.Status != StatusOK {
		stat.Failures++
	}
	if span.Mutates {
		stat.Mutates = true
		if !span.Idempotent {
			stat.Idempotent = false
		}
	}
}

func sortedKeys(set map[string]bool) []string {
	keys := make([]string, 0, len(set))
	for key := range set {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	return keys
}

func sortedEdges(stats map[fault.Edge]*EdgeStat) []EdgeStat {
	edges := make([]EdgeStat, 0, len(stats))
	for _, stat := range stats {
		edges = append(edges, *stat)
	}
	sort.Slice(edges, func(i, j int) bool {
		if edges[i].Caller != edges[j].Caller {
			return edges[i].Caller < edges[j].Caller
		}
		return edges[i].Callee < edges[j].Callee
	})
	return edges
}

func (g Graph) InternalEdges(entry string) []fault.Edge {
	var edges []fault.Edge
	for _, stat := range g.Edges {
		if stat.Caller != entry {
			edges = append(edges, stat.Edge)
		}
	}
	return edges
}
