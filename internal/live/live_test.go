package live

import (
	"os"
	"path/filepath"
	"testing"
)

func TestMain(m *testing.M) {
	if len(os.Args) > 2 && os.Args[1] == "worker" {
		os.Exit(Worker(os.Args[2], os.Stdin, os.Stdout))
	}
	os.Exit(m.Run())
}

func spawner() Spawn {
	return func(ledger string) []string { return []string{os.Args[0], "worker", ledger} }
}

func TestRealWorkerCrashAfterChargeDoubleCharges(t *testing.T) {
	result, err := Run(Config{Orders: []string{"o1", "o2"}, CrashAfterCharge: "o1", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err != nil {
		t.Fatal(err)
	}
	if result.Charges["o1"] != 2 || result.Charges["o2"] != 1 || result.WorkerExits != 1 {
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
	_, err := Run(Config{Orders: []string{"o1"}, CrashAfterCharge: "o9", Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner()})
	if err == nil {
		t.Fatal("expected error")
	}
}
