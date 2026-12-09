package report

import (
	"bytes"
	"html/template"

	"breakpoint/internal/campaign"
)

type rowView struct {
	Number     int
	Fault      string
	Violations string
	Violated   bool
}

type failureView struct {
	Invariant       string
	Detail          string
	Trigger         string
	OriginalOrders  int
	MinimalOrders   int
	MinimalFaults   int
	Command         string
}

type pageView struct {
	Strategy       string
	Seed           uint64
	Budget         int
	OrderCount     int
	FirstViolation int
	Graph          graphView
	Rows           []rowView
	Failures       []failureView
}

func buildView(result campaign.Result) pageView {
	search := result.Search
	view := pageView{
		Strategy:       string(search.Strategy),
		Seed:           search.Config.Seed,
		Budget:         search.Budget,
		OrderCount:     search.Config.OrderCount,
		FirstViolation: search.FirstViolation(),
		Graph:          layout(search.Graph),
	}
	for i, experiment := range search.Experiments {
		view.Rows = append(view.Rows, rowView{
			Number:     i + 1,
			Fault:      experiment.Fault.String(),
			Violations: violationNames(experiment),
			Violated:   experiment.Violated(),
		})
	}
	for _, failure := range result.Failures {
		view.Failures = append(view.Failures, failureView{
			Invariant:      failure.Invariant,
			Detail:         failure.Detail,
			Trigger:        failure.Trigger.String(),
			OriginalOrders: len(failure.Original.Orders),
			MinimalOrders:  len(failure.Minimal.Orders),
			MinimalFaults:  len(failure.Minimal.Faults),
			Command:        failure.Command,
		})
	}
	return view
}

func violationNames(experiment campaign.Experiment) string {
	names := ""
	for i, v := range experiment.Violations {
		if i > 0 {
			names += ", "
		}
		names += v.Invariant
	}
	return names
}

func Render(result campaign.Result) ([]byte, error) {
	parsed, err := template.New("report").Parse(pageTemplate)
	if err != nil {
		return nil, err
	}
	var buffer bytes.Buffer
	if err := parsed.Execute(&buffer, buildView(result)); err != nil {
		return nil, err
	}
	return buffer.Bytes(), nil
}
