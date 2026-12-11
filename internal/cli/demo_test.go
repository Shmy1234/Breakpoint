package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCheckedInDemoMatchesGeneratedArtifacts(t *testing.T) {
	evidence, err := runDemo(defaultSeed)
	if err != nil {
		t.Fatal(err)
	}
	generated := t.TempDir()
	if _, err := saveDemo(generated, evidence); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"index.html", "evidence.json", "results.md"} {
		t.Run(name, func(t *testing.T) {
			want, err := os.ReadFile(filepath.Join(generated, name))
			if err != nil {
				t.Fatal(err)
			}
			got, err := os.ReadFile(filepath.Join("..", "..", "demo", name))
			if err != nil {
				t.Fatal(err)
			}
			if !bytes.Equal(bytes.ReplaceAll(got, []byte("\r\n"), []byte("\n")), want) {
				t.Fatal("checked-in demo differs from regenerated output")
			}
		})
	}
}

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
