package cli

import (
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
