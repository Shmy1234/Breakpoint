package campaign

import (
	"strings"
	"testing"
)

func TestSearchRejectsInvalidInputsEvenWithZeroWork(t *testing.T) {
	tests := []struct {
		config   Config
		strategy Strategy
		budget   int
		message  string
	}{
		{Config{OrderCount: -1}, Ranked, 0, "orders"},
		{Config{OrderCount: 10001}, Ranked, 0, "orders"},
		{Config{}, Ranked, -1, "budget"},
		{Config{}, "unsupported", 0, "strategy"},
	}
	for _, test := range tests {
		t.Run(test.message, func(t *testing.T) {
			if _, err := RunSearch(test.config, test.strategy, test.budget); err == nil || !strings.Contains(err.Error(), test.message) {
				t.Fatalf("want %s validation error, got %v", test.message, err)
			}
		})
	}
}

func TestCompareValidatesBoundsWithNoSeeds(t *testing.T) {
	if _, err := Compare(fixture, -1, nil); err == nil {
		t.Fatal("negative budget accepted")
	}
	if _, err := Compare(Config{OrderCount: -1}, 0, nil); err == nil {
		t.Fatal("negative order count accepted")
	}
	stats, err := Compare(fixture, 0, nil)
	if err != nil || len(stats) != len(Strategies()) {
		t.Fatalf("unexpected empty comparison: %v, %v", stats, err)
	}
	for _, entry := range stats {
		if entry.Seeds != 0 || entry.Found != 0 || entry.MeanDistinct != 0 || entry.MeanToFirst != 0 {
			t.Errorf("unexpected empty statistics: %+v", entry)
		}
	}
}
