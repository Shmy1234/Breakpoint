package main

import (
	"os"

	"breakpoint/internal/cli"
	"breakpoint/internal/live"
)

func main() {
	if len(os.Args) == 3 && (os.Args[1] == "payments-worker" || os.Args[1] == "inventory-worker") {
		os.Exit(live.WorkerProcess(os.Args[2], os.Stdin, os.Stdout))
	}
	os.Exit(cli.Run(os.Args[1:], cli.Env{Out: os.Stdout, Err: os.Stderr, Getenv: os.Getenv, Open: openBrowser}))
}
