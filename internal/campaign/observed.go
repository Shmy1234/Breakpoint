package campaign

import (
	"cmp"
	"math/rand/v2"
	"slices"
)

func ObservedSchedules(counts []int, seed uint64) map[Strategy][]int {
	systematic := make([]int, 2*len(counts))
	for id := range systematic {
		systematic[id] = id
	}
	random := slices.Clone(systematic)
	source := rand.New(rand.NewPCG(seed, randomSourceConstant))
	source.Shuffle(len(random), func(i, j int) { random[i], random[j] = random[j], random[i] })
	ranked := slices.Clone(random)
	slices.SortStableFunc(ranked, func(a, b int) int { return cmp.Compare(counts[b/2], counts[a/2]) })
	return map[Strategy][]int{Ranked: ranked, Random: random, Exhaustive: systematic}
}
