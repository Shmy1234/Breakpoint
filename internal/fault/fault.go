package fault

import (
	"fmt"
	"strings"
)

type Kind string

const (
	Latency   Kind = "latency"
	Error     Kind = "error"
	Crash     Kind = "crash"
	Partition Kind = "partition"
)

func Kinds() []Kind {
	return []Kind{Latency, Error, Crash, Partition}
}

type Edge struct {
	Caller string
	Callee string
}

type Fault struct {
	Edge
	Kind Kind
}

type Plan []Fault

func (f Fault) String() string {
	return f.Caller + ">" + f.Callee + ":" + string(f.Kind)
}

func Parse(text string) (Fault, error) {
	edgePart, kindPart, found := strings.Cut(text, ":")
	if !found {
		return Fault{}, fmt.Errorf("fault %q: missing kind", text)
	}
	caller, callee, found := strings.Cut(edgePart, ">")
	if !found || strings.TrimSpace(caller) == "" || strings.TrimSpace(callee) == "" || strings.Contains(callee, ">") {
		return Fault{}, fmt.Errorf("fault %q: want caller>callee", text)
	}
	kind := Kind(kindPart)
	if !kind.Valid() {
		return Fault{}, fmt.Errorf("fault %q: unknown kind %q", text, kindPart)
	}
	return Fault{Edge: Edge{Caller: caller, Callee: callee}, Kind: kind}, nil
}

func (k Kind) Valid() bool {
	switch k {
	case Latency, Error, Crash, Partition:
		return true
	default:
		return false
	}
}

func ParsePlan(text string) (Plan, error) {
	if text == "" {
		return nil, nil
	}
	var plan Plan
	for _, part := range strings.Split(text, ",") {
		parsed, err := Parse(part)
		if err != nil {
			return nil, err
		}
		plan = append(plan, parsed)
	}
	return plan, nil
}

func (p Plan) String() string {
	parts := make([]string, len(p))
	for i, f := range p {
		parts[i] = f.String()
	}
	return strings.Join(parts, ",")
}

func (p Plan) Lookup(edge Edge) (Kind, bool) {
	for _, f := range p {
		if f.Edge == edge {
			return f.Kind, true
		}
	}
	return "", false
}

func Catalogue(edges []Edge) []Fault {
	var faults []Fault
	for _, edge := range edges {
		for _, kind := range Kinds() {
			faults = append(faults, Fault{Edge: edge, Kind: kind})
		}
	}
	return faults
}
