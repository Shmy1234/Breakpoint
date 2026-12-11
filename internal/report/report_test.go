package report

import (
	"strings"
	"testing"

	"breakpoint/internal/campaign"
)

func renderFor(t *testing.T, budget int) string {
	t.Helper()
	result, err := campaign.Discover(campaign.Config{Seed: 1234, OrderCount: 8}, campaign.Ranked, budget)
	if err != nil {
		t.Fatal(err)
	}
	page, err := Render(result)
	if err != nil {
		t.Fatal(err)
	}
	return string(page)
}

func TestReportShowsGraphCampaignAndRepro(t *testing.T) {
	page := renderFor(t, 20)
	for _, want := range []string{"orders", "payments", "shipping", "inventory", "simulated", "breakpoint replay -seed 1234", "no-double-charge", "<svg"} {
		if !strings.Contains(page, want) {
			t.Errorf("report missing %q", want)
		}
	}
}

func TestReportEmptyStates(t *testing.T) {
	page := renderFor(t, 0)
	for _, want := range []string{"No experiments were run.", "No invariant violations found within the budget."} {
		if !strings.Contains(page, want) {
			t.Errorf("report missing %q", want)
		}
	}
}

func TestReportMarksViolatedRows(t *testing.T) {
	if !strings.Contains(renderFor(t, 20), `class="violated"`) {
		t.Error("no violated rows")
	}
}

func TestReportDescribesEarlyStop(t *testing.T) {
	cfg := campaign.Config{Seed: 1234, OrderCount: 8, StopOnFirst: true}
	result, err := campaign.Discover(cfg, campaign.Ranked, 20)
	if err != nil {
		t.Fatal(err)
	}
	page, err := Render(result)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(page), "Discovery stops at the first experiment") {
		t.Error("early-stop policy is missing from the report")
	}
}

func TestReportProvidesKeyboardTargetsAndNames(t *testing.T) {
	page := renderFor(t, 20)
	for _, want := range []string{
		`class="skip" href="#overview"`,
		`<main id="overview" tabindex="-1">`,
		`<nav class="nav" aria-label="Report sections">`,
		`tabindex="0" role="region" aria-label="Scrollable dependency diagram"`,
		`<summary>Read dependencies as a table</summary>`,
		`<select id="service" aria-controls="dependency-diagram dependency-table">`,
		`<select id="fault-kind" aria-controls="experiment-region">`,
		`id="inspector-title"`,
	} {
		if !strings.Contains(page, want) {
			t.Errorf("report missing %s", want)
		}
	}
}

func TestLayoutPlacesCallersLeftOfCallees(t *testing.T) {
	result, err := campaign.Discover(campaign.Config{Seed: 1, OrderCount: 4}, campaign.Exhaustive, 1)
	if err != nil {
		t.Fatal(err)
	}
	view := layout(result.Search.Graph)
	x := map[string]int{}
	for _, node := range view.Nodes {
		x[node.Name] = node.X
	}
	if !(x["client"] < x["orders"] && x["orders"] < x["payments"] && x["payments"] < x["fraud"]) {
		t.Errorf("columns %v", x)
	}
}
