package live

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestMain(m *testing.M) {
	if len(os.Args) > 2 && os.Args[1] == "worker" {
		code := WorkerProcess(os.Args[2], os.Stdin, os.Stdout)
		if code == crashExitCode && len(os.Args) == 4 {
			time.Sleep(650 * time.Millisecond)
			if os.Args[3] == "unexpected" {
				code = 2
			}
		}
		os.Exit(code)
	}
	os.Exit(m.Run())
}

func spawner() Spawn {
	return func(ledger string) []string { return []string{os.Args[0], "worker", ledger} }
}

func TestRealWorkerCrashAfterChargeDoubleCharges(t *testing.T) {
	result, err := Run(Config{Orders: []string{"o1", "o2"}, Fault: Crash, Target: "o1", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err != nil {
		t.Fatal(err)
	}
	if result.Entries["o1"] != 2 || result.Entries["o2"] != 1 || result.WorkerExits != 1 {
		t.Fatalf("result %+v", result)
	}
	if len(result.Violations) != 1 {
		t.Fatalf("violations %v", result.Violations)
	}
}

func TestRealWorkerWithoutFaultChargesOnce(t *testing.T) {
	result, err := Run(Config{Orders: []string{"o1", "o2"}, Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err != nil {
		t.Fatal(err)
	}
	if len(result.Violations) != 0 || result.WorkerExits != 0 {
		t.Fatalf("result %+v", result)
	}
}

func TestUnknownCrashTargetIsRejected(t *testing.T) {
	_, err := Run(Config{Orders: []string{"o1"}, Fault: Crash, Target: "o9", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestMinimizeKeepsOnlyTheCrashedOrder(t *testing.T) {
	cfg := Config{Orders: []string{"o1", "o2", "o3", "o4"}, Fault: Crash, Target: "o3", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()}
	minimal, err := Minimize(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if len(minimal.Orders) != 1 || minimal.Orders[0] != "o3" {
		t.Fatalf("minimal %v", minimal.Orders)
	}
	if minimal.Command() != "breakpoint live -orders o3 -fault crash -target o3" {
		t.Fatalf("command %q", minimal.Command())
	}
}

func TestMinimizeWithoutViolationFails(t *testing.T) {
	_, err := Minimize(Config{Orders: []string{"o1"}, Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestRealSlowWorkerTimesOutAndRetryDoubleCharges(t *testing.T) {
	cfg := Config{Orders: []string{"o1", "o2"}, Fault: Latency, Target: "o2", Timeout: 300 * time.Millisecond, Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()}
	result, err := Run(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if result.Entries["o2"] != 2 || result.Timeouts != 1 || result.WorkerExits != 0 || len(result.Violations) != 1 {
		t.Fatalf("result %+v", result)
	}
	minimal, err := Minimize(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if minimal.Command() != "breakpoint live -orders o2 -fault latency -target o2 -timeout 300ms" {
		t.Fatalf("command %q", minimal.Command())
	}
}

func TestUnknownFaultKindIsRejected(t *testing.T) {
	_, err := Run(Config{Orders: []string{"o1"}, Fault: "partition", Target: "o1", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestWorkerThatNeverStartsIsReported(t *testing.T) {
	_, err := Run(Config{Orders: []string{"o1"}, Ledger: filepath.Join(t.TempDir(), "missing", "ledger"), Spawn: spawner()})
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestBrokenWorkerStartupIsReported(t *testing.T) {
	ledger := filepath.Join(t.TempDir(), "ledger")
	_, err := Run(Config{Orders: []string{"o1"}, Ledger: ledger, Spawn: func(string) []string { return []string{os.Args[0], "worker", filepath.Join(ledger, "not-a-dir")} }})
	if err == nil {
		t.Fatal("expected error")
	}
}
