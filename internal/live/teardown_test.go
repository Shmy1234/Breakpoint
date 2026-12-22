package live

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestDelayedWorkerTeardown(t *testing.T) {
	for _, mode := range []string{"crash", "unexpected"} {
		t.Run(mode, func(t *testing.T) {
			ledger := filepath.Join(t.TempDir(), "ledger")
			spawn := func(path string) []string {
				return append(spawner()(path), mode)
			}
			result, err := Run(Config{
				Orders: []string{"a"}, Target: "a", Fault: Crash, Recover: true,
				Timeout: 500 * time.Millisecond, Ledger: ledger, Spawn: spawn,
			})
			data, readErr := os.ReadFile(ledger)
			if readErr != nil || string(data) != "a\n" {
				t.Fatalf("ledger %q, error %v", data, readErr)
			}
			if mode == "unexpected" {
				if err == nil || !strings.Contains(err.Error(), "worker failed unexpectedly: exit 2:") {
					t.Fatalf("expected exit 2, got %+v, %v", result, err)
				}
				return
			}
			if err != nil || result.WorkerExits != 1 || result.Timeouts != 0 || len(result.Violations) != 0 {
				t.Fatalf("expected one crash, got %+v, %v", result, err)
			}
		})
	}
}

type brokenOutput struct {
	strings.Builder
}

func (*brokenOutput) Close() error {
	return os.ErrInvalid
}

func TestWorkerOutputCloseFailureOverridesCrash(t *testing.T) {
	ledger := filepath.Join(t.TempDir(), "ledger")
	if err := os.WriteFile(ledger, nil, 0600); err != nil {
		t.Fatal(err)
	}
	out := new(brokenOutput)
	code := WorkerProcess(ledger, strings.NewReader("a 1\n"), out)
	if code != 2 || out.String() != "ready\n" {
		t.Fatalf("exit %d, output %q", code, out.String())
	}
}
