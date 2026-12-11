package cli

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"breakpoint/internal/campaign"
	"breakpoint/internal/report"
	"breakpoint/internal/shop"
	"breakpoint/internal/trace"
)

type demoEvidence struct {
	Kind             string           `json:"kind"`
	Campaign         campaign.Result  `json:"campaign"`
	Comparison       []campaign.Stats `json:"comparison"`
	ComparisonBudget int              `json:"comparisonBudget"`
	BaselineSpans    []trace.Span     `json:"baselineSpans"`
}

func demo(args []string, env Env) (int, error) {
	set := newFlagSet("demo", env)
	directory := set.String("out", "artifacts/demo", "directory for report and simulation evidence")
	noOpen := set.Bool("no-open", false, "generate files without launching the browser")
	seed := set.Uint64("seed", seedDefault(env), "checkout workload seed")
	if err := parseFlags(set, args); err != nil {
		return exitUsage, err
	}
	fmt.Fprintln(env.Out, "Running seeded checkout, fault discovery and baselines (simulated)...")
	evidence, err := runDemo(*seed)
	if err != nil {
		return exitUsage, err
	}
	path, err := saveDemo(*directory, evidence)
	if err != nil {
		return exitUsage, err
	}
	printComparison(env.Out, evidence.Comparison, evidence.ComparisonBudget)
	fmt.Fprintln(env.Out, "Report:", path)
	fmt.Fprintln(env.Out, "Evidence and results:", filepath.Dir(path))
	if *noOpen {
		return exitOK, nil
	}
	if env.Open == nil {
		return exitUsage, fmt.Errorf("browser launcher unavailable; open %s manually or use -no-open", path)
	}
	if err := env.Open(path); err != nil {
		return exitUsage, fmt.Errorf("open %s manually or use -no-open: %w", path, err)
	}
	return exitOK, nil
}

func runDemo(seed uint64) (demoEvidence, error) {
	cfg := campaign.Config{Seed: seed, OrderCount: defaultOrderCount}
	result, err := campaign.Discover(cfg, campaign.Ranked, defaultBudget)
	if err != nil {
		return demoEvidence{}, err
	}
	seeds := make([]uint64, compareRepeats)
	for i := range seeds {
		seeds[i] = uint64(i + 1)
	}
	stats, err := campaign.Compare(cfg, compareBudget, seeds)
	if err != nil {
		return demoEvidence{}, err
	}
	baseline, err := shop.Run(cfg.Baseline())
	if err != nil {
		return demoEvidence{}, err
	}
	return demoEvidence{Kind: "simulated", Campaign: result, Comparison: stats, ComparisonBudget: compareBudget, BaselineSpans: baseline.Spans}, nil
}

func saveDemo(directory string, evidence demoEvidence) (string, error) {
	if err := os.MkdirAll(directory, 0o755); err != nil {
		return "", err
	}
	page, err := report.RenderWithComparison(evidence.Campaign, evidence.Comparison, evidence.ComparisonBudget)
	if err != nil {
		return "", err
	}
	data, err := json.MarshalIndent(evidence, "", "  ")
	if err != nil {
		return "", err
	}
	files := []struct {
		name string
		data []byte
	}{{"index.html", page}, {"evidence.json", append(data, '\n')}, {"results.md", demoResults(evidence)}}
	for _, file := range files {
		if err := os.WriteFile(filepath.Join(directory, file.name), file.data, 0o644); err != nil {
			return "", err
		}
	}
	return filepath.Abs(filepath.Join(directory, "index.html"))
}

func demoResults(evidence demoEvidence) []byte {
	var out bytes.Buffer
	fmt.Fprintf(&out, "# Simulated strategy comparison\n\nSeeds 1..%d; %d experiments per strategy per seed; %d orders per seed.\n\n", compareRepeats, evidence.ComparisonBudget, defaultOrderCount)
	fmt.Fprint(&out, "Mean to first includes runs with a discovered failure only. These are deliberately planted bugs in the bundled fixture.\n\n")
	fmt.Fprintln(&out, "| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |")
	fmt.Fprintln(&out, "|---|---:|---:|---:|")
	for _, stats := range evidence.Comparison {
		fmt.Fprintf(&out, "| %s | %d/%d | %.2f | %.2f |\n", stats.Strategy, stats.Found, stats.Seeds, stats.MeanToFirst, stats.MeanDistinct)
	}
	fmt.Fprint(&out, "\n## Minimized reproductions (simulated)\n\n")
	for _, failure := range evidence.Campaign.Failures {
		fmt.Fprintf(&out, "- %s: %d -> %d orders; %d fault.\n", failure.Invariant, len(failure.Original.Orders), len(failure.Minimal.Orders), len(failure.Minimal.Faults))
	}
	return out.Bytes()
}
