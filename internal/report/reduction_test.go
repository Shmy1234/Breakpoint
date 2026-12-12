package report

import (
	"strings"
	"testing"
)

func TestReportShowsRecordedReductionAndBothSimulatedTraces(t *testing.T) {
	page := renderFor(t, 20)
	for _, want := range []string{
		"Fault reduction replay",
		"Original trace for order o3",
		"Minimized trace for order o3",
		"Simulated dataset",
		"Replay verified",
		"DecrementStock",
		"timeout",
		"1000 ms",
		"data-orders=\"8\"",
		"data-orders=\"3\"",
		"data-orders=\"1\"",
	} {
		if !strings.Contains(page, want) {
			t.Errorf("report missing %q", want)
		}
	}
	if strings.Contains(renderFor(t, 0), "Fault reduction replay") {
		t.Error("empty campaign contains a fault reduction replay")
	}
}
