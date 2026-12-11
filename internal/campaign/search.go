package campaign

import (
	"fmt"

	"breakpoint/internal/fault"
	"breakpoint/internal/invariant"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
	"breakpoint/internal/trace"
)

type Config struct {
	Seed        uint64
	OrderCount  int
	StopOnFirst bool `json:"StopOnFirst,omitempty"`
}

type Experiment struct {
	Fault      fault.Fault
	Violations []invariant.Violation
}

type Search struct {
	Config      Config
	Strategy    Strategy
	Budget      int
	Graph       trace.Graph
	Experiments []Experiment
}

func (c Config) Baseline() scenario.Scenario {
	return scenario.Scenario{Seed: c.Seed, Orders: scenario.Generate(c.Seed, c.OrderCount)}
}

func (e Experiment) Violated() bool {
	return len(e.Violations) > 0
}

func validateBounds(cfg Config, budget int) error {
	if cfg.OrderCount < 0 || cfg.OrderCount > 10000 {
		return fmt.Errorf("orders must be 0..10000")
	}
	if budget < 0 {
		return fmt.Errorf("budget must be nonnegative")
	}
	return nil
}

func RunSearch(cfg Config, strategy Strategy, budget int) (Search, error) {
	if err := validateBounds(cfg, budget); err != nil {
		return Search{}, err
	}
	if _, err := ParseStrategy(string(strategy)); err != nil {
		return Search{}, err
	}
	base := cfg.Baseline()
	baseline, err := shop.Run(base)
	if err != nil {
		return Search{}, err
	}
	graph := trace.BuildGraph(baseline.Spans)
	ordered := Order(strategy, graph, cfg.Seed)
	ordered = ordered[:min(budget, len(ordered))]
	search := Search{Config: cfg, Strategy: strategy, Budget: budget, Graph: graph}
	for _, f := range ordered {
		experiment := base
		experiment.Faults = fault.Plan{f}
		outcome, err := shop.Run(experiment)
		if err != nil {
			return Search{}, err
		}
		entry := Experiment{Fault: f, Violations: invariant.Check(outcome)}
		search.Experiments = append(search.Experiments, entry)
		if cfg.StopOnFirst && entry.Violated() {
			break
		}
	}
	return search, nil
}

func (s Search) FirstViolation() int {
	for i, experiment := range s.Experiments {
		if experiment.Violated() {
			return i + 1
		}
	}
	return 0
}

func (s Search) Distinct() []string {
	var all []invariant.Violation
	for _, experiment := range s.Experiments {
		all = append(all, experiment.Violations...)
	}
	return invariant.Names(all)
}

func (s Search) FirstTrigger(name string) (Experiment, bool) {
	for _, experiment := range s.Experiments {
		for _, v := range experiment.Violations {
			if v.Invariant == name {
				return experiment, true
			}
		}
	}
	return Experiment{}, false
}
