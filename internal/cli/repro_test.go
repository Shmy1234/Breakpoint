package cli

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func TestPrintedReproductionRunsInTheHostShell(t *testing.T) {
	binary := filepath.Join(t.TempDir(), "breakpoint.exe")
	if output, err := exec.Command("go", "build", "-o", binary, "../../cmd/breakpoint").CombinedOutput(); err != nil {
		t.Fatalf("build: %v: %s", err, output)
	}
	_, output, _ := run(t, "discover", "-seed", "1234")
	for _, line := range strings.Split(output, "\n") {
		command, found := strings.CutPrefix(strings.TrimSpace(line), "repro: breakpoint ")
		if !found {
			continue
		}
		shell := exec.Command("sh", "-c", "'"+binary+"' "+command)
		if runtime.GOOS == "windows" {
			shell = exec.Command("powershell", "-NoProfile", "-Command", "& '"+binary+"' "+command+"; exit $LASTEXITCODE")
		}
		replayed, err := shell.CombinedOutput()
		if err == nil || shell.ProcessState.ExitCode() != exitViolated || !strings.Contains(string(replayed), "VIOLATION") {
			t.Fatalf("repro failed in shell: %v: %s", err, replayed)
		}
	}
}

func TestLiveCrashReplaysThroughRealProcesses(t *testing.T) {
	binary := filepath.Join(t.TempDir(), "breakpoint.exe")
	if output, err := exec.Command("go", "build", "-o", binary, "../../cmd/breakpoint").CombinedOutput(); err != nil {
		t.Fatalf("build: %v: %s", err, output)
	}
	crashed := exec.Command(binary, "live", "-orders", "o1,o2", "-fault", "crash", "-target", "o1")
	out, _ := crashed.CombinedOutput()
	if crashed.ProcessState.ExitCode() != exitViolated || !strings.Contains(string(out), "o1 ledger charges=2") || !strings.Contains(string(out), "exits observed: 1, timeouts observed: 0") {
		t.Fatalf("crash replay: %s", out)
	}
	clean := exec.Command(binary, "live", "-orders", "o1,o2")
	out, _ = clean.CombinedOutput()
	if clean.ProcessState.ExitCode() != exitOK || !strings.Contains(string(out), "no invariant violated") {
		t.Fatalf("clean replay: %s", out)
	}
	bad := exec.Command(binary, "live", "-orders", "o1", "-fault", "crash", "-target", "o9")
	out, _ = bad.CombinedOutput()
	if bad.ProcessState.ExitCode() != exitUsage {
		t.Fatalf("bad target: %s", out)
	}
}

func TestLiveMinimizesAndWritesTopologyReport(t *testing.T) {
	binary := filepath.Join(t.TempDir(), "breakpoint.exe")
	if output, err := exec.Command("go", "build", "-o", binary, "../../cmd/breakpoint").CombinedOutput(); err != nil {
		t.Fatalf("build: %v: %s", err, output)
	}
	path := filepath.Join(t.TempDir(), "live.html")
	cmd := exec.Command(binary, "live", "-orders", "o1,o2,o3", "-fault", "crash", "-target", "o2", "-report", path)
	out, _ := cmd.CombinedOutput()
	if cmd.ProcessState.ExitCode() != exitViolated || !strings.Contains(string(out), "repro: breakpoint live -orders o2 -fault crash -target o2") {
		t.Fatalf("live: %s", out)
	}
	page, err := os.ReadFile(path)
	if err != nil || !strings.Contains(string(page), "live-evidence") {
		t.Fatalf("report: %v", err)
	}
	fields := strings.Fields("live -orders o2 -fault crash -target o2")
	replay := exec.Command(binary, fields...)
	replayed, _ := replay.CombinedOutput()
	if replay.ProcessState.ExitCode() != exitViolated {
		t.Fatalf("replay: %s", replayed)
	}
}

func TestLiveLatencyReplaysThroughRealProcesses(t *testing.T) {
	binary := filepath.Join(t.TempDir(), "breakpoint.exe")
	if output, err := exec.Command("go", "build", "-o", binary, "../../cmd/breakpoint").CombinedOutput(); err != nil {
		t.Fatalf("build: %v: %s", err, output)
	}
	slow := exec.Command(binary, "live", "-orders", "o1,o2", "-fault", "latency", "-target", "o1", "-timeout", "300ms")
	out, _ := slow.CombinedOutput()
	if slow.ProcessState.ExitCode() != exitViolated || !strings.Contains(string(out), "timeouts observed: 1") || !strings.Contains(string(out), "repro: breakpoint live -orders o1 -fault latency -target o1") {
		t.Fatalf("latency: %s", out)
	}
	unsupported := exec.Command(binary, "live", "-orders", "o1", "-fault", "partition", "-target", "o1")
	out, _ = unsupported.CombinedOutput()
	if unsupported.ProcessState.ExitCode() != exitUsage {
		t.Fatalf("unsupported: %s", out)
	}
}
