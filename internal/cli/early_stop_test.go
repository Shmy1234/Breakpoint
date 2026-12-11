package cli

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDiscoverEarlyStopWritesOnlyExecutedExperiments(t *testing.T) {
	path := filepath.Join(t.TempDir(), "results", "report.html")
	code, out, errOut := run(t, "discover", "-strategy", "exhaustive", "-stop-on-first", "-report", path)
	if code != exitOK || errOut != "" {
		t.Fatalf("exit %d: %s", code, errOut)
	}
	if !strings.Contains(out, "First violation at experiment 3 (simulated)") || strings.Contains(out, "orders>inventory:partition") {
		t.Fatalf("unexpected discovery output: %s", out)
	}
	page, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if got := strings.Count(string(page), "<tr data-violated=") + strings.Count(string(page), "<tr class=\"violated\""); got != 3 {
		t.Errorf("report contains %d experiments; want 3", got)
	}
}
