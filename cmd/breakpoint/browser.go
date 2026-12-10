package main

import (
	"net/url"
	"os/exec"
	"path/filepath"
	"runtime"
)

func openBrowser(path string) error {
	filePath := filepath.ToSlash(path)
	if runtime.GOOS == "windows" {
		filePath = "/" + filePath
	}
	target := (&url.URL{Scheme: "file", Path: filePath}).String()
	commands := map[string][]string{
		"windows": {"rundll32", "url.dll,FileProtocolHandler", target},
		"darwin":  {"open", target},
		"linux":   {"xdg-open", target},
	}
	args, found := commands[runtime.GOOS]
	if !found {
		args = commands["linux"]
	}
	return exec.Command(args[0], args[1:]...).Run()
}
