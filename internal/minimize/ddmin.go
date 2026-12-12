package minimize

func DDMin[T any](items []T, fails func([]T) bool) []T {
	return DDMinWithReductions(items, fails, nil)
}

func DDMinWithReductions[T any](items []T, fails func([]T) bool, accepted func([]T)) []T {
	current := items
	granularity := 2
	for len(current) >= 2 {
		parts := split(current, granularity)
		next, nextGranularity, reduced := reduce(parts, granularity, fails)
		if reduced {
			current, granularity = next, nextGranularity
			if accepted != nil {
				accepted(current)
			}
			continue
		}
		if granularity >= len(current) {
			break
		}
		granularity = min(len(current), granularity*2)
	}
	return current
}

func reduce[T any](parts [][]T, granularity int, fails func([]T) bool) ([]T, int, bool) {
	for _, part := range parts {
		if fails(part) {
			return part, 2, true
		}
	}
	for i := range parts {
		complement := without(parts, i)
		if fails(complement) {
			return complement, max(granularity-1, 2), true
		}
	}
	return nil, granularity, false
}

func split[T any](items []T, count int) [][]T {
	count = min(count, len(items))
	parts := make([][]T, 0, count)
	for i := 0; i < count; i++ {
		start := i * len(items) / count
		end := (i + 1) * len(items) / count
		parts = append(parts, append([]T(nil), items[start:end]...))
	}
	return parts
}

func without[T any](parts [][]T, skip int) []T {
	var joined []T
	for i, part := range parts {
		if i != skip {
			joined = append(joined, part...)
		}
	}
	return joined
}
