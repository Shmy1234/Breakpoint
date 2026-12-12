package campaign

import (
	"fmt"
	"reflect"
	"slices"

	"breakpoint/internal/fault"
	"breakpoint/internal/invariant"
	"breakpoint/internal/minimize"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
)

type Failure struct {
	Invariant string
	Detail    string
	Trigger   fault.Fault
	Original  scenario.Scenario
	Minimal   scenario.Scenario
	Command   string
	sizes     []ReductionSize
}

type ReductionSize struct {
	Orders int
	Faults int
}

func (f Failure) ReductionSizes() []ReductionSize {
	return slices.Clone(f.sizes)
}

type Result struct {
	Search   Search
	Failures []Failure
}

type element struct {
	isFault bool
	fault   fault.Fault
	order   scenario.Order
}

func violates(s scenario.Scenario, name string) bool {
	outcome, err := shop.Run(s)
	if err != nil {
		return false
	}
	return slices.Contains(invariant.Names(invariant.Check(outcome)), name)
}

func Reproduces(s scenario.Scenario, name string) bool {
	first, err := shop.Run(s)
	if err != nil {
		return false
	}
	second, err := shop.Run(s)
	if err != nil {
		return false
	}
	return reflect.DeepEqual(first, second) && slices.Contains(invariant.Names(invariant.Check(first)), name)
}

func elementsOf(s scenario.Scenario) []element {
	var elements []element
	for _, f := range s.Faults {
		elements = append(elements, element{isFault: true, fault: f})
	}
	for _, order := range s.Orders {
		elements = append(elements, element{order: order})
	}
	return elements
}

func scenarioOf(seed uint64, elements []element) scenario.Scenario {
	result := scenario.Scenario{Seed: seed}
	for _, e := range elements {
		if e.isFault {
			result.Faults = append(result.Faults, e.fault)
		} else {
			result.Orders = append(result.Orders, e.order)
		}
	}
	return result
}

func Minimize(s scenario.Scenario, name string) scenario.Scenario {
	return minimizeScenario(s, name, nil)
}

func minimizeScenario(s scenario.Scenario, name string, accepted func([]element)) scenario.Scenario {
	kept := minimize.DDMinWithReductions(elementsOf(s), func(elements []element) bool {
		return violates(scenarioOf(s.Seed, elements), name)
	}, accepted)
	return scenarioOf(s.Seed, kept)
}

func BuildFailure(original scenario.Scenario, name string, detail string) (Failure, error) {
	sizes := []ReductionSize{{Orders: len(original.Orders), Faults: len(original.Faults)}}
	minimal := minimizeScenario(original, name, func(elements []element) {
		size := ReductionSize{}
		for _, element := range elements {
			if element.isFault {
				size.Faults++
			} else {
				size.Orders++
			}
		}
		sizes = append(sizes, size)
	})
	if !Reproduces(minimal, name) {
		return Failure{}, fmt.Errorf("violation %s did not reproduce from its minimized scenario", name)
	}
	trigger := fault.Fault{}
	if len(minimal.Faults) > 0 {
		trigger = minimal.Faults[0]
	}
	return Failure{
		Invariant: name,
		Detail:    detail,
		Trigger:   trigger,
		Original:  original,
		Minimal:   minimal,
		Command:   minimal.Command(),
		sizes:     sizes,
	}, nil
}

func Discover(cfg Config, strategy Strategy, budget int) (Result, error) {
	search, err := RunSearch(cfg, strategy, budget)
	if err != nil {
		return Result{}, err
	}
	result := Result{Search: search}
	for _, name := range search.Distinct() {
		experiment, _ := search.FirstTrigger(name)
		original := cfg.Baseline()
		original.Faults = fault.Plan{experiment.Fault}
		failure, err := BuildFailure(original, name, detailOf(experiment, name))
		if err != nil {
			return Result{}, err
		}
		result.Failures = append(result.Failures, failure)
	}
	return result, nil
}

func detailOf(experiment Experiment, name string) string {
	for _, v := range experiment.Violations {
		if v.Invariant == name {
			return v.Detail
		}
	}
	return ""
}
