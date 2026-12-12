package live

import (
	"bytes"
	"errors"
	"os"
)

func recoverOrders(cfg Config) (Result, error) {
	file, err := os.OpenFile(cfg.Ledger, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
	if err != nil {
		return Result{}, err
	}
	if err := file.Close(); err != nil {
		return Result{}, err
	}
	first, err := execute(cfg)
	if err != nil || len(first.Violations) > 0 {
		return first, err
	}
	before, err := os.ReadFile(cfg.Ledger)
	if err != nil {
		return Result{}, err
	}
	cfg.Target, cfg.Fault = "", ""
	replay, err := execute(cfg)
	if err != nil {
		return Result{}, err
	}
	after, err := os.ReadFile(cfg.Ledger)
	if err != nil {
		return Result{}, err
	}
	if !bytes.Equal(before, after) || replay.WorkerExits+replay.Timeouts != 0 {
		return Result{}, errors.New("replay changed the ledger or required a retry")
	}
	return first, nil
}
