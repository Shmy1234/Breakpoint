package campaign

import (
	"reflect"
	"testing"
)

func TestEarlyStopKeepsTheExactPrefixThroughFirstViolation(t *testing.T) {
	for _, strategy := range Strategies() {
		t.Run(string(strategy), func(t *testing.T) {
			full, err := RunSearch(fixture, strategy, 100)
			if err != nil {
				t.Fatal(err)
			}
			first := full.FirstViolation()
			if first == 0 {
				t.Fatal("fixture did not produce a violation")
			}
			config := fixture
			config.StopOnFirst = true
			stopped, err := Discover(config, strategy, 100)
			if err != nil {
				t.Fatal(err)
			}
			if !reflect.DeepEqual(stopped.Search.Experiments, full.Experiments[:first]) {
				t.Fatalf("early search did not stop at experiment %d", first)
			}
			if len(stopped.Failures) != len(stopped.Search.Distinct()) || len(stopped.Failures) == 0 {
				t.Fatalf("failures do not cover the first experiment: %+v", stopped.Failures)
			}
			for _, failure := range stopped.Failures {
				if !Reproduces(failure.Minimal, failure.Invariant) {
					t.Errorf("early failure %s does not replay", failure.Invariant)
				}
			}
		})
	}
}

func TestEarlyStopRespectsBoundsWhenThereIsNoViolation(t *testing.T) {
	tests := []struct {
		name   string
		orders int
		budget int
		want   int
	}{
		{"zero budget", fixture.OrderCount, 0, 0},
		{"empty workload", 0, 20, 0},
		{"budget ends before violation", fixture.OrderCount, 1, 1},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			config := Config{Seed: fixture.Seed, OrderCount: test.orders, StopOnFirst: true}
			search, err := RunSearch(config, Exhaustive, test.budget)
			if err != nil {
				t.Fatal(err)
			}
			if len(search.Experiments) != test.want || search.FirstViolation() != 0 {
				t.Fatalf("unexpected early-stop result: %+v", search)
			}
		})
	}
}
