package cli

import (
	"errors"
	"flag"
	"fmt"
	"io"
	"strconv"
)

const (
	defaultSeed       = 1234
	defaultOrderCount = 8
	defaultBudget     = 20
	compareBudget     = 5
	compareRepeats    = 20
)

const (
	exitOK       = 0
	exitViolated = 1
	exitUsage    = 2
)

const usage = "usage: breakpoint demo|discover|replay|minimize|compare|schedule|live [flags]"

type Env struct {
	Out    io.Writer
	Err    io.Writer
	Getenv func(string) string
	Open   func(string) error
}

func Run(args []string, env Env) int {
	if len(args) == 0 {
		fmt.Fprintln(env.Err, usage)
		return exitUsage
	}
	commands := map[string]func([]string, Env) (int, error){
		"demo":     demo,
		"discover": discover,
		"replay":   replay,
		"minimize": minimizeCommand,
		"compare":  compare,
		"schedule": schedule,
		"live":     liveCommand,
	}
	command, known := commands[args[0]]
	if !known {
		fmt.Fprintln(env.Err, usage)
		return exitUsage
	}
	code, err := command(args[1:], env)
	if errors.Is(err, flag.ErrHelp) {
		return exitOK
	}
	if err != nil {
		fmt.Fprintln(env.Err, "error:", err)
		return exitUsage
	}
	return code
}

func seedDefault(env Env) uint64 {
	if env.Getenv != nil {
		if parsed, err := strconv.ParseUint(env.Getenv("RANDOM_SEED"), 10, 64); err == nil {
			return parsed
		}
	}
	return defaultSeed
}

func newFlagSet(name string, env Env) *flag.FlagSet {
	set := flag.NewFlagSet(name, flag.ContinueOnError)
	set.SetOutput(env.Err)
	return set
}

func parseFlags(set *flag.FlagSet, args []string) error {
	if err := set.Parse(args); err != nil {
		return err
	}
	if set.NArg() != 0 {
		return fmt.Errorf("unexpected argument %q", set.Arg(0))
	}
	return nil
}
