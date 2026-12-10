package main

import (
	"os"

	"breakpoint/internal/cli"
)

func main() {
	os.Exit(cli.Run(os.Args[1:], cli.Env{Out: os.Stdout, Err: os.Stderr, Getenv: os.Getenv, Open: openBrowser}))
}
