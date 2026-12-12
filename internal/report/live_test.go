package report

import (
	"strings"
	"testing"

	"breakpoint/internal/campaign"
)

func TestRenderLiveMarksPaymentsEdgeWithRealEvidence(t *testing.T) {
	result, err := campaign.Discover(campaign.Config{Seed: 1234, OrderCount: 4}, campaign.Ranked, 5)
	if err != nil {
		t.Fatal(err)
	}
	page, err := RenderLive(result, LiveEvidence{Fault: "crash", Orders: 3, MinimalOrders: 1, WorkerExits: 1, Charges: 2, Order: "o2", Command: "breakpoint live -orders o2 -fault crash -target o2"})
	if err != nil {
		t.Fatal(err)
	}
	html := string(page)
	for _, want := range []string{`id="live-evidence"`, `data-live-edge="orders&gt;payments"`, "real worker processes", "breakpoint live -orders o2 -fault crash -target o2", "charged 2 times", `<g class="live-edge" data-caller="orders" data-callee="payments">`, "calls, live crash</text>"} {
		if !strings.Contains(html, want) {
			t.Errorf("missing %q", want)
		}
	}
	plain, _ := Render(result)
	if strings.Contains(string(plain), "live-evidence") {
		t.Error("plain report should not include live evidence")
	}
	if strings.Contains(string(plain), `class="live-edge"`) {
		t.Error("plain report should not mark a live edge")
	}
}
