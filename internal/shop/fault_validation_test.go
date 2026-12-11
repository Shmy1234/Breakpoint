package shop

import (
	"strings"
	"testing"

	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
)

func TestRunRejectsInvalidAndOverlappingFaults(t *testing.T) {
	edge := fault.Edge{Caller: Orders, Callee: Payments}
	tests := []struct {
		plan fault.Plan
		want string
	}{
		{fault.Plan{{Edge: edge, Kind: ""}}, "unknown kind"},
		{fault.Plan{{Edge: edge, Kind: "invalid"}}, "unknown kind"},
		{fault.Plan{{Edge: edge, Kind: fault.Error}, {Edge: edge, Kind: fault.Latency}}, "same edge"},
	}
	for _, test := range tests {
		if _, err := Run(scenario.Scenario{Faults: test.plan}); err == nil || !strings.Contains(err.Error(), test.want) {
			t.Errorf("plan %v: want %q, got %v", test.plan, test.want, err)
		}
	}
}
