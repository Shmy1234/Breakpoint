package live

import (
	"bufio"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"strings"

	"breakpoint/internal/minimize"
)

const maxAttempts = 2

const crashExitCode = 3

type Spawn func(ledger string) []string

type Config struct {
	Orders           []string
	CrashAfterCharge string
	Ledger           string
	Spawn            Spawn
}

type Result struct {
	Charges     map[string]int
	WorkerExits int
	Violations  []string
}

type worker struct {
	cmd   *exec.Cmd
	in    io.WriteCloser
	reply *bufio.Reader
}

func start(cfg Config) (*worker, error) {
	argv := cfg.Spawn(cfg.Ledger)
	cmd := exec.Command(argv[0], argv[1:]...)
	in, err := cmd.StdinPipe()
	if err != nil {
		return nil, err
	}
	out, err := cmd.StdoutPipe()
	if err != nil {
		return nil, err
	}
	if err := cmd.Start(); err != nil {
		return nil, err
	}
	return &worker{cmd: cmd, in: in, reply: bufio.NewReader(out)}, nil
}

func (w *worker) charge(id string, crash bool) error {
	flag := "0"
	if crash {
		flag = "1"
	}
	if _, err := fmt.Fprintf(w.in, "%s %s\n", id, flag); err != nil {
		return err
	}
	line, err := w.reply.ReadString('\n')
	if err != nil {
		return err
	}
	if strings.TrimSpace(line) != "ok" {
		return fmt.Errorf("worker replied %q", line)
	}
	return nil
}

func Run(cfg Config) (Result, error) {
	if err := validate(cfg); err != nil {
		return Result{}, err
	}
	if err := os.WriteFile(cfg.Ledger, nil, 0o600); err != nil {
		return Result{}, err
	}
	result := Result{}
	var w *worker
	crashed := false
	for _, id := range cfg.Orders {
		for attempt := 0; attempt < maxAttempts; attempt++ {
			if w == nil {
				started, err := start(cfg)
				if err != nil {
					return Result{}, err
				}
				w = started
			}
			crash := id == cfg.CrashAfterCharge && !crashed
			err := w.charge(id, crash)
			if err == nil {
				break
			}
			crashed = crashed || crash
			if code := exitOf(w.cmd.Wait()); code != crashExitCode {
				return Result{}, fmt.Errorf("worker failed unexpectedly: exit %d: %w", code, err)
			}
			result.WorkerExits++
			w = nil
		}
	}
	if w != nil {
		w.in.Close()
		if err := w.cmd.Wait(); err != nil {
			return Result{}, err
		}
	}
	charges, err := readLedger(cfg.Ledger)
	if err != nil {
		return Result{}, err
	}
	result.Charges = charges
	for _, id := range cfg.Orders {
		if charges[id] > 1 {
			result.Violations = append(result.Violations, fmt.Sprintf("no-double-charge: order %s charged %d times in the ledger", id, charges[id]))
		}
	}
	return result, nil
}

func validate(cfg Config) error {
	if len(cfg.Orders) == 0 {
		return errors.New("at least one order is required")
	}
	seen := map[string]bool{}
	for _, id := range cfg.Orders {
		if id == "" || strings.ContainsAny(id, " \n,") || seen[id] {
			return fmt.Errorf("invalid or duplicate order id %q", id)
		}
		seen[id] = true
	}
	if cfg.CrashAfterCharge != "" && !seen[cfg.CrashAfterCharge] {
		return fmt.Errorf("crash target %q is not in the workload", cfg.CrashAfterCharge)
	}
	return nil
}

func exitOf(err error) int {
	var exit *exec.ExitError
	if errors.As(err, &exit) {
		return exit.ExitCode()
	}
	if err == nil {
		return 0
	}
	return -1
}

func readLedger(path string) (map[string]int, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	charges := map[string]int{}
	for _, line := range strings.Fields(string(data)) {
		charges[line]++
	}
	return charges, nil
}

func Worker(ledger string, in io.Reader, out io.Writer) int {
	file, err := os.OpenFile(ledger, os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return 2
	}
	defer file.Close()
	scanner := bufio.NewScanner(in)
	for scanner.Scan() {
		fields := strings.Fields(scanner.Text())
		if len(fields) != 2 {
			return 2
		}
		if _, err := fmt.Fprintln(file, fields[0]); err != nil {
			return 2
		}
		if err := file.Sync(); err != nil {
			return 2
		}
		if fields[1] == "1" {
			return crashExitCode
		}
		fmt.Fprintln(out, "ok")
	}
	return 0
}

type Minimal struct {
	Orders           []string
	CrashAfterCharge string
	Result           Result
}

func (m Minimal) Command() string {
	return fmt.Sprintf("breakpoint live -orders %s -crash-after-charge %s", strings.Join(m.Orders, ","), m.CrashAfterCharge)
}

func Minimize(cfg Config) (Minimal, error) {
	first, err := Run(cfg)
	if err != nil {
		return Minimal{}, err
	}
	if len(first.Violations) == 0 {
		return Minimal{}, errors.New("no invariant violated; nothing to minimize")
	}
	var runErr error
	fails := func(orders []string) bool {
		trial := cfg
		trial.Orders = orders
		if validate(trial) != nil {
			return false
		}
		result, err := Run(trial)
		if err != nil {
			runErr = err
			return false
		}
		return len(result.Violations) > 0
	}
	orders := minimize.DDMin(cfg.Orders, fails)
	if runErr != nil {
		return Minimal{}, runErr
	}
	final := cfg
	final.Orders = orders
	result, err := Run(final)
	if err != nil {
		return Minimal{}, err
	}
	return Minimal{Orders: orders, CrashAfterCharge: cfg.CrashAfterCharge, Result: result}, nil
}
