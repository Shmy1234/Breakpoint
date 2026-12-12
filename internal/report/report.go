package report

import (
	"bytes"
	"html/template"
	"strings"

	"breakpoint/internal/campaign"
	"breakpoint/internal/fault"
)

type rowView struct {
	Number     int
	Fault      string
	Kind       string
	Violations string
	Violated   bool
}

type failureView struct {
	Invariant      string
	Detail         string
	Trigger        string
	Edge           string
	Experiment     int
	OriginalOrders int
	MinimalOrders  int
	MinimalFaults  int
	Command        string
	Explanation    string
	Number         int
}

type pageView struct {
	Strategy        string
	Seed            uint64
	Budget          int
	OrderCount      int
	FirstViolation  int
	StopOnFirst     bool
	Graph           graphView
	FaultKinds      []string
	Rows            []rowView
	Failures        []failureView
	ExperimentCount int
	CandidateCount  int
	ServiceCount    int
	Comparison      []campaign.Stats
	CompareBudget   int
	Replay          *reductionView
	Live            *LiveEvidence
}

func buildView(result campaign.Result) pageView {
	search := result.Search
	view := pageView{
		Strategy:        string(search.Strategy),
		Seed:            search.Config.Seed,
		Budget:          search.Budget,
		OrderCount:      search.Config.OrderCount,
		FirstViolation:  search.FirstViolation(),
		StopOnFirst:     search.Config.StopOnFirst,
		Graph:           layout(search.Graph),
		FaultKinds:      faultKindNames(),
		ExperimentCount: len(search.Experiments),
		CandidateCount:  len(search.Graph.InternalEdges("client")) * len(fault.Kinds()),
		ServiceCount:    len(search.Graph.Services),
	}
	firstSeen := make(map[string]int)
	for i, experiment := range search.Experiments {
		for _, violation := range experiment.Violations {
			if firstSeen[violation.Invariant] == 0 {
				firstSeen[violation.Invariant] = i + 1
			}
		}
		view.Rows = append(view.Rows, rowView{
			Number:     i + 1,
			Fault:      experiment.Fault.String(),
			Kind:       string(experiment.Fault.Kind),
			Violations: violationNames(experiment),
			Violated:   experiment.Violated(),
		})
	}
	for i, failure := range result.Failures {
		view.Failures = append(view.Failures, viewFailure(failure, i+1, firstSeen[failure.Invariant]))
	}
	return view
}

func viewFailure(failure campaign.Failure, number, experiment int) failureView {
	return failureView{
		Invariant:      failure.Invariant,
		Detail:         failure.Detail,
		Trigger:        failure.Trigger.String(),
		Edge:           failure.Trigger.Caller + ">" + failure.Trigger.Callee,
		Experiment:     experiment,
		OriginalOrders: len(failure.Original.Orders),
		MinimalOrders:  len(failure.Minimal.Orders),
		MinimalFaults:  len(failure.Minimal.Faults),
		Command:        strings.Replace(failure.Command, "breakpoint ", "go run ./cmd/breakpoint ", 1),
		Explanation:    explanation(failure.Invariant),
		Number:         number,
	}
}

func faultKindNames() []string {
	kinds := fault.Kinds()
	names := make([]string, len(kinds))
	for i, kind := range kinds {
		names[i] = string(kind)
	}
	return names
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
	return renderWithReplay(buildView(result), result.Failures)
}

func RenderWithComparison(result campaign.Result, stats []campaign.Stats, budget int) ([]byte, error) {
	view := buildView(result)
	view.Comparison = stats
	view.CompareBudget = budget
	return renderWithReplay(view, result.Failures)
}

func renderWithReplay(view pageView, failures []campaign.Failure) ([]byte, error) {
	if len(failures) > 0 {
		replay, err := replayView(failures[0])
		if err != nil {
			return nil, err
		}
		view.Replay = replay
	}
	return renderPage(view)
}

func explanation(name string) string {
	explanations := map[string]string{
		"no-double-charge":     "A payment completes, but its response is lost. The caller retries a non-idempotent charge and bills the same order again.",
		"stock-never-negative": "A stock decrement completes before a timeout. Retrying the mutation reserves the same units twice and can drive stock below zero.",
		"paid-orders-ship":     "Payment succeeds and shipping fails. Without a refund or recovery step, a paid order never ships.",
	}
	return explanations[name]
}

func renderPage(view pageView) ([]byte, error) {
	parsed, err := template.New("report").Parse(pageTemplate + replayTemplate)
	if err != nil {
		return nil, err
	}
	var buffer bytes.Buffer
	if err := parsed.Execute(&buffer, view); err != nil {
		return nil, err
	}
	return buffer.Bytes(), nil
}

type LiveEvidence struct {
	Fault         string
	Timeouts      int
	Orders        int
	MinimalOrders int
	WorkerExits   int
	Service       string
	Entries       int
	Order         string
	Command       string
}

func RenderLive(result campaign.Result, evidence LiveEvidence) ([]byte, error) {
	view := buildView(result)
	if evidence.Service == "" {
		evidence.Service = "payments"
	}
	view.Live = &evidence
	return renderWithReplay(view, result.Failures)
}
