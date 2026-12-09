package shop

import (
	"errors"
	"fmt"

	"breakpoint/internal/fault"
	"breakpoint/internal/trace"
)

const (
	Entry         = "client"
	Orders        = "orders"
	Inventory     = "inventory"
	Payments      = "payments"
	Shipping      = "shipping"
	Notifications = "notifications"
	Fraud         = "fraud"
)

const (
	epochNanos     int64 = 1_700_000_000_000_000_000
	callCostNanos  int64 = 1_000_000
	timeoutNanos   int64 = 1_000_000_000
	maxAttempts          = 2
	singleAttempt        = 1
)

var (
	errInjected    = errors.New("injected error")
	errTimeout     = errors.New("timeout")
	errUnavailable = errors.New("service unavailable")
)

type callSpec struct {
	caller     string
	callee     string
	operation  string
	mutates    bool
	idempotent bool
	attempts   int
}

type delivery struct {
	spec    callSpec
	spanID  string
	start   int64
	attempt int
	handler func(spanID string) error
}

type world struct {
	plan    fault.Plan
	clock   int64
	spanSeq int
	traceID string
	spans   []trace.Span
	down    map[string]bool
	stock   map[string]int
	charges map[string]int
	shipped map[string]bool
}

func newWorld(plan fault.Plan) *world {
	return &world{
		plan:    plan,
		down:    map[string]bool{},
		stock:   map[string]int{"widget": 3, "gadget": 3, "gizmo": 3},
		charges: map[string]int{},
		shipped: map[string]bool{},
	}
}

func (w *world) call(spec callSpec, parentID string, handler func(spanID string) error) error {
	var err error
	for i := 0; i < spec.attempts; i++ {
		err = w.attempt(spec, parentID, i, handler)
		if err == nil {
			return nil
		}
	}
	return err
}

func (w *world) attempt(spec callSpec, parentID string, index int, handler func(spanID string) error) error {
	w.spanSeq++
	spanID := fmt.Sprintf("%016x", w.spanSeq)
	start := w.clock
	err := w.deliver(delivery{spec: spec, spanID: spanID, start: start, attempt: index, handler: handler})
	w.spans = append(w.spans, trace.Span{
		TraceID:       w.traceID,
		SpanID:        spanID,
		ParentID:      parentID,
		Caller:        spec.caller,
		Callee:        spec.callee,
		Operation:     spec.operation,
		StartNanos:    epochNanos + start,
		DurationNanos: w.clock - start,
		Mutates:       spec.mutates,
		Idempotent:    spec.idempotent,
		Status:        statusOf(err),
	})
	return err
}

func (w *world) deliver(d delivery) error {
	w.clock += callCostNanos
	if w.down[d.spec.callee] {
		return errUnavailable
	}
	kind, injected := w.plan.Lookup(fault.Edge{Caller: d.spec.caller, Callee: d.spec.callee})
	if !injected {
		return d.handler(d.spanID)
	}
	return w.deliverFaulted(kind, d)
}

func (w *world) deliverFaulted(kind fault.Kind, d delivery) error {
	switch kind {
	case fault.Error:
		return errInjected
	case fault.Partition:
		w.clock = d.start + timeoutNanos
		return errTimeout
	case fault.Latency:
		if d.attempt > 0 {
			return d.handler(d.spanID)
		}
		_ = d.handler(d.spanID)
		w.clock = max(w.clock, d.start+timeoutNanos)
		return errTimeout
	default:
		_ = d.handler(d.spanID)
		w.down[d.spec.callee] = true
		return errUnavailable
	}
}

func statusOf(err error) string {
	switch {
	case err == nil:
		return trace.StatusOK
	case errors.Is(err, errTimeout):
		return trace.StatusTimeout
	default:
		return trace.StatusError
	}
}
