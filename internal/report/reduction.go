package report

import (
	"fmt"
	"slices"
	"strings"
	"time"

	"breakpoint/internal/campaign"
	"breakpoint/internal/fault"
	"breakpoint/internal/scenario"
	"breakpoint/internal/shop"
	"breakpoint/internal/trace"
)

type reductionView struct {
	Invariant string
	Trigger   fault.Fault
	OrderID   string
	Frames    []reductionFrame
	Original  []traceRow
	Minimal   []traceRow
}

type reductionFrame struct {
	campaign.ReductionSize
	Label string
}

type traceRow struct {
	Operation string
	Edge      string
	Offset    string
	Duration  string
	Status    string
	Affected  bool
}

func replayView(failure campaign.Failure) (*reductionView, error) {
	stages := failure.ReductionSizes()
	if len(stages) == 0 || len(failure.Minimal.Orders) == 0 || len(failure.Minimal.Faults) == 0 {
		return nil, nil
	}
	orderID := failure.Minimal.Orders[0].ID
	original, err := orderTrace(failure.Original, orderID, failure.Trigger.Edge)
	if err != nil {
		return nil, err
	}
	minimal, err := orderTrace(failure.Minimal, orderID, failure.Trigger.Edge)
	if err != nil {
		return nil, err
	}
	frames := make([]reductionFrame, len(stages))
	for i, size := range stages {
		frames[i] = reductionFrame{size, reductionLabel(i, stages)}
	}
	return &reductionView{failure.Invariant, failure.Trigger, orderID, frames, original, minimal}, nil
}

func reductionLabel(index int, stages []campaign.ReductionSize) string {
	switch {
	case index == 0 && len(stages) == 1:
		return "Original workload | Replay verified"
	case index == 0:
		return "Original workload"
	case index == len(stages)-1:
		return "Replay verified"
	default:
		return "Reduction accepted"
	}
}

func orderTrace(input scenario.Scenario, orderID string, target fault.Edge) ([]traceRow, error) {
	outcome, err := shop.Run(input)
	if err != nil {
		return nil, err
	}
	start, orderIndex := 0, 0
	for i, span := range outcome.Spans {
		if span.ParentID != "" {
			continue
		}
		if outcome.Results[orderIndex].ID == orderID {
			return viewTrace(outcome.Spans[start:i+1], span.StartNanos, target), nil
		}
		start = i + 1
		orderIndex++
	}
	return nil, fmt.Errorf("trace missing for order %s", orderID)
}

func viewTrace(spans []trace.Span, started int64, target fault.Edge) []traceRow {
	slices.SortStableFunc(spans, func(left, right trace.Span) int {
		return strings.Compare(left.SpanID, right.SpanID)
	})
	rows := make([]traceRow, 0, len(spans))
	for _, span := range spans {
		rows = append(rows, traceRow{
			Operation: span.Operation,
			Edge:      span.Caller + " > " + span.Callee,
			Offset:    milliseconds(span.StartNanos - started),
			Duration:  milliseconds(span.DurationNanos),
			Status:    span.Status,
			Affected:  span.Caller == target.Caller && span.Callee == target.Callee,
		})
	}
	return rows
}

func milliseconds(nanos int64) string {
	return fmt.Sprintf("%g ms", float64(nanos)/float64(time.Millisecond))
}
