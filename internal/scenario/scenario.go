package scenario

import (
	"fmt"
	"math/rand/v2"
	"strconv"
	"strings"

	"breakpoint/internal/fault"
)

var skus = []string{"widget", "gadget", "gizmo"}

type Order struct {
	ID  string
	SKU string
	Qty int
}

type Scenario struct {
	Seed   uint64
	Faults fault.Plan
	Orders []Order
}

func (o Order) String() string {
	return o.ID + ":" + o.SKU + ":" + strconv.Itoa(o.Qty)
}

func Generate(seed uint64, count int) []Order {
	source := rand.New(rand.NewPCG(seed, seed^0x9e3779b97f4a7c15))
	orders := make([]Order, count)
	for i := range orders {
		orders[i] = Order{
			ID:  "o" + strconv.Itoa(i+1),
			SKU: skus[source.IntN(len(skus))],
			Qty: 1 + source.IntN(2),
		}
	}
	return orders
}

func ParseOrders(text string) ([]Order, error) {
	if text == "" {
		return nil, nil
	}
	var orders []Order
	for _, part := range strings.Split(text, ",") {
		fields := strings.Split(part, ":")
		if len(fields) != 3 {
			return nil, fmt.Errorf("order %q: want id:sku:qty", part)
		}
		qty, err := strconv.Atoi(fields[2])
		if err != nil || qty < 1 {
			return nil, fmt.Errorf("order %q: quantity must be a positive integer", part)
		}
		orders = append(orders, Order{ID: fields[0], SKU: fields[1], Qty: qty})
	}
	return orders, nil
}

func OrdersString(orders []Order) string {
	parts := make([]string, len(orders))
	for i, order := range orders {
		parts[i] = order.String()
	}
	return strings.Join(parts, ",")
}

func (s Scenario) Command() string {
	parts := []string{"breakpoint", "replay", "-seed", strconv.FormatUint(s.Seed, 10)}
	if len(s.Faults) > 0 {
		parts = append(parts, "-faults", s.Faults.String())
	}
	if len(s.Orders) > 0 {
		parts = append(parts, "-orders", OrdersString(s.Orders))
	}
	return strings.Join(parts, " ")
}
