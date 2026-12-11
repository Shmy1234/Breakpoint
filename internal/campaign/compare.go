package campaign

type Stats struct {
	Strategy     Strategy
	Seeds        int
	Found        int
	MeanToFirst  float64
	MeanDistinct float64
}

func Compare(cfg Config, budget int, seeds []uint64) ([]Stats, error) {
	if err := validateBounds(cfg, budget); err != nil {
		return nil, err
	}
	var all []Stats
	for _, strategy := range Strategies() {
		stats, err := compareStrategy(cfg, strategy, budget, seeds)
		if err != nil {
			return nil, err
		}
		all = append(all, stats)
	}
	return all, nil
}

func compareStrategy(cfg Config, strategy Strategy, budget int, seeds []uint64) (Stats, error) {
	stats := Stats{Strategy: strategy, Seeds: len(seeds)}
	totalFirst, totalDistinct := 0, 0
	for _, seed := range seeds {
		run := cfg
		run.Seed = seed
		search, err := RunSearch(run, strategy, budget)
		if err != nil {
			return Stats{}, err
		}
		totalDistinct += len(search.Distinct())
		if first := search.FirstViolation(); first > 0 {
			stats.Found++
			totalFirst += first
		}
	}
	if stats.Found > 0 {
		stats.MeanToFirst = float64(totalFirst) / float64(stats.Found)
	}
	if len(seeds) > 0 {
		stats.MeanDistinct = float64(totalDistinct) / float64(len(seeds))
	}
	return stats, nil
}
