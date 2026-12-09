package campaign

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"sort"
	"strings"

	"breakpoint/internal/fault"
	"breakpoint/internal/invariant"
	"breakpoint/internal/shop"
	"breakpoint/internal/trace"
)

type Strategy string

const (
	Ranked     Strategy = "ranked"
	Random     Strategy = "random"
	Exhaustive Strategy = "exhaustive"
)

const (
	ownerWeight          = 3
	nonIdempotentWeight  = 2
	mutatingWeight       = 1
	callCountCap         = 999
	scoreScale           = 1000
	randomSourceConstant = 0x5bd1e995
)

func Strategies() []Strategy {
	return []Strategy{Ranked, Random, Exhaustive}
}

func ParseStrategy(text string) (Strategy, error) {
	for _, known := range Strategies() {
		if string(known) == text {
			return known, nil
		}
	}
	return "", fmt.Errorf("unknown strategy %q", text)
}

func Order(strategy Strategy, graph trace.Graph, seed uint64) []fault.Fault {
	catalogue := fault.Catalogue(graph.InternalEdges(shop.Entry))
	switch strategy {
	case Ranked:
		return rank(graph, catalogue)
	case Random:
		return shuffled(catalogue, seed)
	default:
		return alphabetical(catalogue)
	}
}

func alphabetical(faults []fault.Fault) []fault.Fault {
	result := slices.Clone(faults)
	slices.SortFunc(result, func(a, b fault.Fault) int { return strings.Compare(a.String(), b.String()) })
	return result
}

func shuffled(faults []fault.Fault, seed uint64) []fault.Fault {
	result := slices.Clone(faults)
	source := rand.New(rand.NewPCG(seed, randomSourceConstant))
	source.Shuffle(len(result), func(i, j int) { result[i], result[j] = result[j], result[i] })
	return result
}

func rank(graph trace.Graph, catalogue []fault.Fault) []fault.Fault {
	stats := map[fault.Edge]trace.EdgeStat{}
	for _, stat := range graph.Edges {
		stats[stat.Edge] = stat
	}
	owners := map[string]bool{}
	for _, owner := range invariant.StateOwners() {
		owners[owner] = true
	}
	ranked := slices.Clone(catalogue)
	sort.SliceStable(ranked, func(i, j int) bool {
		left, right := stats[ranked[i].Edge], stats[ranked[j].Edge]
		leftScore, rightScore := edgeScore(left, owners), edgeScore(right, owners)
		if leftScore != rightScore {
			return leftScore > rightScore
		}
		return kindPriority(left.Mutates, ranked[i].Kind) < kindPriority(right.Mutates, ranked[j].Kind)
	})
	return ranked
}

func edgeScore(stat trace.EdgeStat, owners map[string]bool) int {
	score := 0
	if owners[stat.Callee] {
		score += ownerWeight
	}
	if stat.Mutates {
		score += mutatingWeight
		if !stat.Idempotent {
			score += nonIdempotentWeight
		}
	}
	return score*scoreScale + min(stat.Calls, callCountCap)
}

func kindPriority(mutates bool, kind fault.Kind) int {
	preference := []fault.Kind{fault.Error, fault.Partition, fault.Latency, fault.Crash}
	if mutates {
		preference = []fault.Kind{fault.Latency, fault.Crash, fault.Error, fault.Partition}
	}
	return slices.Index(preference, kind)
}
