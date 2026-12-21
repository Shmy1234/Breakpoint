package cli

import (
	"breakpoint/internal/campaign"
	"encoding/json"
	"errors"
)

func schedule(args []string, env Env) (int, error) {
	set := newFlagSet("schedule", env)
	countsJSON := set.String("counts", "", "healthy RPC counts in first-seen order (JSON array)")
	seed := set.Uint64("seed", defaultSeed, "paired shuffle seed")
	if err := parseFlags(set, args); err != nil {
		return exitUsage, err
	}
	var counts []int
	if err := json.Unmarshal([]byte(*countsJSON), &counts); err != nil || len(counts) == 0 {
		return exitUsage, errors.New("provide a nonempty array of healthy counts")
	}
	for _, count := range counts {
		if count <= 0 {
			return exitUsage, errors.New("counts must be positive")
		}
	}
	return exitOK, json.NewEncoder(env.Out).Encode(campaign.ObservedSchedules(counts, *seed))
}
