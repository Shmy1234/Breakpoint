package shop

import (
	"strconv"

	"breakpoint/internal/scenario"
)

const (
	StatusCompleted = "completed"
	StatusRejected  = "rejected"
	StatusFailed    = "failed"
)

func edgeSpec(caller, callee, operation string, mutates, idempotent bool, attempts int) callSpec {
	return callSpec{caller: caller, callee: callee, operation: operation, mutates: mutates, idempotent: idempotent, attempts: attempts}
}

func (w *world) placeOrder(index int, order scenario.Order) string {
	w.traceID = strconv.FormatInt(int64(index+1), 16)
	root := edgeSpec(Entry, Orders, "PlaceOrder", true, false, singleAttempt)
	status := StatusCompleted
	_ = w.call(root, "", func(spanID string) error {
		var flowErr error
		status, flowErr = w.fulfil(spanID, order)
		if status == StatusFailed {
			return flowErr
		}
		return nil
	})
	return status
}

func (w *world) fulfil(parent string, order scenario.Order) (string, error) {
	if status, err := w.reserveStock(parent, order); status != StatusCompleted {
		return status, err
	}
	if err := w.charge(parent, order); err != nil {
		w.restock(parent, order)
		return StatusFailed, err
	}
	if err := w.ship(parent, order); err != nil {
		return StatusFailed, err
	}
	w.notify(parent, order)
	return StatusCompleted, nil
}

func (w *world) reserveStock(parent string, order scenario.Order) (string, error) {
	available := false
	check := edgeSpec(Orders, Inventory, "CheckStock", false, true, maxAttempts)
	err := w.call(check, parent, func(string) error {
		available = w.stock[order.SKU] >= order.Qty
		return nil
	})
	if err != nil {
		return StatusFailed, err
	}
	if !available {
		return StatusRejected, nil
	}
	decrement := edgeSpec(Orders, Inventory, "DecrementStock", true, false, maxAttempts)
	err = w.call(decrement, parent, func(string) error {
		w.stock[order.SKU] -= order.Qty
		return nil
	})
	if err != nil {
		return StatusFailed, err
	}
	return StatusCompleted, nil
}

func (w *world) restock(parent string, order scenario.Order) {
	restock := edgeSpec(Orders, Inventory, "RestockItem", true, false, singleAttempt)
	_ = w.call(restock, parent, func(string) error {
		w.stock[order.SKU] += order.Qty
		return nil
	})
}

func (w *world) charge(parent string, order scenario.Order) error {
	spec := edgeSpec(Orders, Payments, "Charge", true, false, maxAttempts)
	return w.call(spec, parent, func(spanID string) error {
		score := edgeSpec(Payments, Fraud, "ScoreOrder", false, true, singleAttempt)
		if err := w.call(score, spanID, func(string) error { return nil }); err != nil {
			return err
		}
		w.charges[order.ID]++
		return nil
	})
}

func (w *world) ship(parent string, order scenario.Order) error {
	spec := edgeSpec(Orders, Shipping, "Ship", true, true, maxAttempts)
	return w.call(spec, parent, func(string) error {
		w.shipped[order.ID] = true
		return nil
	})
}

func (w *world) notify(parent string, order scenario.Order) {
	spec := edgeSpec(Orders, Notifications, "SendReceipt", true, false, singleAttempt)
	_ = w.call(spec, parent, func(string) error { return nil })
}
