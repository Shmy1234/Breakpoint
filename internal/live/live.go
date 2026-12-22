package live

import (
	"bufio"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"

	"breakpoint/internal/minimize"
)

type Kind string

const (
	Crash   Kind = "crash"
	Latency Kind = "latency"
)

const (
	maxAttempts    = 2
	crashExitCode  = 3
	defaultTimeout = time.Second
	slowFactor     = 3
)

var errTimeout = errors.New("worker did not reply before the timeout")

type Spawn func(ledger string) []string

type Config struct {
	Recover bool
	Service string
	Orders  []string
	Fault   Kind
	Target  string
	Timeout time.Duration
	Ledger  string
	Spawn   Spawn
}

type Result struct {
	Entries     map[string]int
	WorkerExits int
	Timeouts    int
	Violations  []string
}

type worker struct {
	cmd     *exec.Cmd
	in      io.WriteCloser
	replies chan string
}

func (cfg Config) timeout() time.Duration {
	if cfg.Timeout > 0 {
		return cfg.Timeout
	}
	return defaultTimeout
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
	replies := make(chan string, 1)
	go func() {
		scanner := bufio.NewScanner(out)
		for scanner.Scan() {
			replies <- scanner.Text()
		}
		close(replies)
	}()
	if line, open := <-replies; !open || line != "ready" {
		cmd.Process.Kill()
		cmd.Wait()
		return nil, fmt.Errorf("worker did not start: %q", line)
	}
	return &worker{cmd: cmd, in: in, replies: replies}, nil
}

func (w *worker) apply(id, mode string, timeout time.Duration) error {
	if _, err := fmt.Fprintf(w.in, "%s %s\n", id, mode); err != nil {
		return err
	}
	select {
	case line, open := <-w.replies:
		if !open {
			return io.EOF
		}
		if line != "ok" {
			return fmt.Errorf("worker replied %q", line)
		}
		return nil
	case <-time.After(timeout):
		return errTimeout
	}
}

func modeFor(cfg Config, id string, injected bool) string {
	if injected || id != cfg.Target {
		return "0"
	}
	if cfg.Fault == Crash {
		return "1"
	}
	return strconv.FormatInt(int64(cfg.timeout()*slowFactor/time.Millisecond), 10)
}

func Run(cfg Config) (Result, error) {
	if err := validate(cfg); err != nil {
		return Result{}, err
	}
	if cfg.Recover {
		return recoverOrders(cfg)
	}
	if err := os.WriteFile(cfg.Ledger, nil, 0o600); err != nil {
		return Result{}, err
	}
	return execute(cfg)
}

func execute(cfg Config) (Result, error) {
	result := Result{}
	var w *worker
	injected := false
	for _, id := range cfg.Orders {
		for attempt := 0; attempt < maxAttempts; attempt++ {
			if w == nil {
				started, err := start(cfg)
				if err != nil {
					return Result{}, err
				}
				w = started
			}
			mode := modeFor(cfg, id, injected)
			if cfg.Recover {
				mode = "once:" + mode
			}
			err := w.apply(id, mode, cfg.timeout())
			if err == nil {
				break
			}
			injected = injected || strings.TrimPrefix(mode, "once:") != "0"
			if err := recordFailure(w, err, &result); err != nil {
				return Result{}, err
			}
			w = nil
			if attempt+1 == maxAttempts {
				return Result{}, fmt.Errorf("retry failed for %s: %w", id, err)
			}
		}
	}
	if w != nil {
		w.in.Close()
		if err := w.cmd.Wait(); err != nil {
			return Result{}, err
		}
	}
	return finish(cfg, result)
}

func recordFailure(w *worker, err error, result *Result) error {
	if errors.Is(err, errTimeout) {
		w.cmd.Process.Kill()
		w.cmd.Wait()
		result.Timeouts++
		return nil
	}
	if code := exitOf(w.cmd.Wait()); code != crashExitCode {
		return fmt.Errorf("worker failed unexpectedly: exit %d: %w", code, err)
	}
	result.WorkerExits++
	return nil
}

func finish(cfg Config, result Result) (Result, error) {
	entries, err := readLedger(cfg.Ledger)
	if err != nil {
		return Result{}, err
	}
	result.Entries = entries
	for _, id := range cfg.Orders {
		if entries[id] == 0 {
			return Result{}, fmt.Errorf("missing ledger entry for %s", id)
		}
		if cfg.Service == "inventory" && entries[id] > 1 {
			result.Violations = append(result.Violations, fmt.Sprintf("stock-never-negative: order %s stock=%d", id, 1-entries[id]))
		} else if entries[id] > 1 {
			result.Violations = append(result.Violations, fmt.Sprintf("no-double-charge: order %s charged %d times in the ledger", id, entries[id]))
		}
	}
	return result, nil
}

var validID = regexp.MustCompile("^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$")

func validate(cfg Config) error {
	if cfg.Service != "" && cfg.Service != "payments" && cfg.Service != "inventory" {
		return errors.New("service must be payments or inventory")
	}
	if cfg.Timeout < 0 || cfg.Timeout > time.Minute || (cfg.Timeout > 0 && cfg.Timeout < time.Millisecond) {
		return errors.New("timeout must be 1ms to 1m or zero for default")
	}
	if len(cfg.Orders) == 0 {
		return errors.New("at least one order is required")
	}
	seen := map[string]bool{}
	for _, id := range cfg.Orders {
		if !validID.MatchString(id) || seen[id] {
			return fmt.Errorf("invalid or duplicate order id %q", id)
		}
		seen[id] = true
	}
	if cfg.Fault == "" && cfg.Target == "" {
		return nil
	}
	if cfg.Fault != Crash && cfg.Fault != Latency {
		return fmt.Errorf("fault %q is not supported live; use crash or latency", cfg.Fault)
	}
	if !seen[cfg.Target] {
		return fmt.Errorf("fault target %q is not in the workload", cfg.Target)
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
	entries := map[string]int{}
	for _, line := range strings.Fields(string(data)) {
		entries[line]++
	}
	return entries, nil
}

type Minimal struct {
	Service string
	Timeout time.Duration
	Orders  []string
	Fault   Kind
	Target  string
	Result  Result
}

func (m Minimal) Command() string {
	command := fmt.Sprintf("breakpoint live -orders %s -fault %s -target %s", strings.Join(m.Orders, ","), m.Fault, m.Target)
	if m.Service == "inventory" {
		command += " -service inventory"
	}
	if m.Timeout > 0 {
		command += " -timeout " + m.Timeout.String()
	}
	return command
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
	if len(result.Violations) == 0 {
		return Minimal{}, errors.New("minimal replay did not reproduce failure")
	}
	return Minimal{Service: cfg.Service, Timeout: cfg.Timeout, Orders: orders, Fault: cfg.Fault, Target: cfg.Target, Result: result}, nil
}

func WorkerProcess(ledger string, in io.Reader, out io.WriteCloser) int {
	code := Worker(ledger, in, out)
	if err := out.Close(); err != nil {
		return 2
	}
	return code
}

func Worker(ledger string, in io.Reader, out io.Writer) int {
	file, err := os.OpenFile(ledger, os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return 2
	}
	defer file.Close()
	seen, err := readLedger(ledger)
	if err != nil {
		return 2
	}
	fmt.Fprintln(out, "ready")
	scanner := bufio.NewScanner(in)
	for scanner.Scan() {
		fields := strings.Fields(scanner.Text())
		if len(fields) != 2 {
			return 2
		}
		id, mode := fields[0], fields[1]
		if raw, once := strings.CutPrefix(mode, "once:"); once {
			if seen[id] > 0 {
				fmt.Fprintln(out, "ok")
				continue
			}
			seen[id] = 1
			mode = raw
		}
		if code := handle(file, id, mode, out); code >= 0 {
			return code
		}
	}
	return 0
}

func handle(file *os.File, id, mode string, out io.Writer) int {
	if _, err := fmt.Fprintln(file, id); err != nil {
		return 2
	}
	if err := file.Sync(); err != nil {
		return 2
	}
	if mode == "1" {
		return crashExitCode
	}
	if delay, err := strconv.Atoi(mode); err == nil && delay > 0 {
		time.Sleep(time.Duration(delay) * time.Millisecond)
	}
	fmt.Fprintln(out, "ok")
	return -1
}
