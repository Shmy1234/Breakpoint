package live

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestRecoveryPreservesLedger(t *testing.T) {
	for _, service := range []string{"payments", "inventory"} {
		for _, fault := range []Kind{Crash, Latency} {
			cfg := Config{Service: service, Orders: []string{"a", "b", "c"}, Target: "b", Fault: fault, Timeout: 500 * time.Millisecond, Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner(), Recover: true}
			if err := os.WriteFile(cfg.Ledger, []byte("prior\na\n"), 0600); err != nil {
				t.Fatal(err)
			}
			result, err := Run(cfg)
			if err != nil || len(result.Violations) != 0 || result.WorkerExits+result.Timeouts != 1 || (fault == Crash) != (result.WorkerExits == 1) {
				t.Fatalf("%s %s %+v %v", service, fault, result, err)
			}
			data, err := os.ReadFile(cfg.Ledger)
			if err != nil || string(data) != "prior\na\nb\nc\n" {
				t.Fatalf("%q %v", data, err)
			}
		}
	}
}

func TestRecoveryKeepsExistingViolation(t *testing.T) {
	cfg := Config{Orders: []string{"a"}, Ledger: filepath.Join(t.TempDir(), "ledger"), Spawn: spawner(), Recover: true}
	if err := os.WriteFile(cfg.Ledger, []byte("a\na\n"), 0600); err != nil {
		t.Fatal(err)
	}
	result, err := Run(cfg)
	if err != nil || len(result.Violations) != 1 || result.Entries["a"] != 2 {
		t.Fatalf("%+v %v", result, err)
	}
}
