package cli

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func run(t *testing.T, args ...string) (int, string, string) {
	t.Helper()
	var out, errOut bytes.Buffer
	code := Run(args, Env{Out: &out, Err: &errOut, Getenv: func(string) string { return "" }})
	return code, out.String(), errOut.String()
}

func reproLines(output string) [][]string {
	var commands [][]string
	for _, line := range strings.Split(output, "\n") {
		if command, found := strings.CutPrefix(strings.TrimSpace(line), "repro: "); found {
			fields := strings.Fields(command)[1:]
			for i := range fields {
				fields[i] = strings.Trim(fields[i], "'")
			}
			commands = append(commands, fields)
		}
	}
	return commands
}

func TestDiscoverReportsLabelledFailuresWithRepros(t *testing.T) {
	code, out, _ := run(t, "discover", "-seed", "1234")
	if code != exitOK {
		t.Fatalf("exit %d", code)
	}
	for _, want := range []string{"simulated", "First violation at experiment", "no-double-charge", "stock-never-negative", "paid-orders-ship"} {
		if !strings.Contains(out, want) {
			t.Errorf("output missing %q", want)
		}
	}
	if len(reproLines(out)) != 3 {
		t.Errorf("repro lines %d", len(reproLines(out)))
	}
}

func TestEveryPrintedReproReplaysToAViolation(t *testing.T) {
	_, out, _ := run(t, "discover", "-seed", "42")
	for _, command := range reproLines(out) {
		code, replayed, _ := run(t, command...)
		if code != exitViolated || !strings.Contains(replayed, "VIOLATION") {
			t.Errorf("repro %v exit %d output %s", command, code, replayed)
		}
	}
}

func TestDiscoverWritesReport(t *testing.T) {
	path := filepath.Join(t.TempDir(), "report.html")
	if code, _, errOut := run(t, "discover", "-report", path); code != exitOK {
		t.Fatalf("exit %d: %s", code, errOut)
	}
	page, err := os.ReadFile(path)
	if err != nil || !strings.Contains(string(page), "Breakpoint report") {
		t.Errorf("report not written: %v", err)
	}
}

func TestDiscoverCreatesReportParentDirectories(t *testing.T) {
	path := filepath.Join(t.TempDir(), "reports", "nested", "report.html")
	if code, _, errOut := run(t, "discover", "-report", path); code != exitOK {
		t.Fatalf("exit %d: %s", code, errOut)
	}
	if _, err := os.Stat(path); err != nil {
		t.Fatal(err)
	}
}

func TestReplayWithoutFaultsPasses(t *testing.T) {
	code, out, _ := run(t, "replay", "-seed", "1", "-orders", "o1:widget:1")
	if code != exitOK || !strings.Contains(out, "no invariant violated") {
		t.Errorf("exit %d output %s", code, out)
	}
}

func TestReplayRefusesFaultsOutsideReferenceApp(t *testing.T) {
	code, _, errOut := run(t, "replay", "-faults", "client>orders:crash", "-orders", "o1:widget:1")
	if code != exitUsage || !strings.Contains(errOut, "outside the reference app") {
		t.Errorf("exit %d err %s", code, errOut)
	}
}

func TestMinimizeShrinksToOneFaultAndOneOrder(t *testing.T) {
	code, out, _ := run(t, "minimize", "-seed", "1", "-faults", "orders>payments:latency,orders>notifications:crash", "-orders", "o1:widget:1,o2:gadget:1,o3:gizmo:1")
	if code != exitViolated || !strings.Contains(out, "1 faults and 1 orders") {
		t.Errorf("exit %d output %s", code, out)
	}
}

func TestCompareListsEveryStrategy(t *testing.T) {
	code, out, _ := run(t, "compare", "-repeats", "3")
	if code != exitOK {
		t.Fatalf("exit %d", code)
	}
	for _, want := range []string{"ranked", "random", "exhaustive", "simulated"} {
		if !strings.Contains(out, want) {
			t.Errorf("output missing %q", want)
		}
	}
}

func TestUsageErrors(t *testing.T) {
	cases := [][]string{{}, {"explode"}, {"discover", "-strategy", "clever"}, {"replay", "-faults", "nonsense"}}
	for _, args := range cases {
		if code, _, _ := run(t, args...); code != exitUsage {
			t.Errorf("%v exit %d", args, code)
		}
	}
}

func TestSeedComesFromEnvironment(t *testing.T) {
	var out bytes.Buffer
	env := Env{Out: &out, Err: &out, Getenv: func(string) string { return "77" }}
	Run([]string{"discover", "-budget", "1"}, env)
	if !strings.Contains(out.String(), "seed=77") {
		t.Errorf("output %s", out.String())
	}
}
