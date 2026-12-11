package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDemoWritesDeterministicReportAndSimulationEvidence(t *testing.T) {
	first, second := filepath.Join(t.TempDir(), "demo"), filepath.Join(t.TempDir(), "demo")
	for _, directory := range []string{first, second} {
		code, output, errOut := run(t, "demo", "-out", directory, "-no-open")
		if code != exitOK || !strings.Contains(output, "simulated") {
			t.Fatalf("exit %d: %s: %s", code, output, errOut)
		}
	}
	for _, name := range []string{"index.html", "evidence.json", "results.md"} {
		left, err := os.ReadFile(filepath.Join(first, name))
		if err != nil {
			t.Fatal(err)
		}
		right, err := os.ReadFile(filepath.Join(second, name))
		if err != nil || !bytes.Equal(left, right) {
			t.Fatalf("%s is not reproducible: %v", name, err)
		}
	}
	data, _ := os.ReadFile(filepath.Join(first, "evidence.json"))
	var evidence struct {
		Kind       string `json:"kind"`
		Comparison []struct {
			Found int
			Seeds int
		} `json:"comparison"`
	}
	if err := json.Unmarshal(data, &evidence); err != nil || evidence.Kind != "simulated" || len(evidence.Comparison) != 3 || evidence.Comparison[0].Seeds != 20 {
		t.Fatalf("invalid simulation evidence: %s: %v", data, err)
	}
}
