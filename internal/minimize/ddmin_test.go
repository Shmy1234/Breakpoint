package minimize

import (
	"slices"
	"testing"
)

func numbers(count int) []int {
	items := make([]int, count)
	for i := range items {
		items[i] = i + 1
	}
	return items
}

func containsAll(required ...int) func([]int) bool {
	return func(items []int) bool {
		for _, want := range required {
			if !slices.Contains(items, want) {
				return false
			}
		}
		return true
	}
}

func TestDDMinFindsRequiredElements(t *testing.T) {
	cases := []struct {
		name     string
		size     int
		required []int
	}{
		{"single", 10, []int{7}},
		{"pair", 10, []int{3, 7}},
		{"edges", 16, []int{1, 16}},
		{"triple", 31, []int{2, 17, 30}},
		{"all", 4, []int{1, 2, 3, 4}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got := DDMin(numbers(c.size), containsAll(c.required...))
			slices.Sort(got)
			if !slices.Equal(got, c.required) {
				t.Errorf("got %v want %v", got, c.required)
			}
		})
	}
}

func TestDDMinResultIsOneMinimalForThresholdFailure(t *testing.T) {
	fails := func(items []int) bool {
		sum := 0
		for _, item := range items {
			sum += item
		}
		return sum >= 20
	}
	got := DDMin(numbers(12), fails)
	if !fails(got) {
		t.Fatalf("result %v does not fail", got)
	}
	for i := range got {
		reduced := slices.Delete(slices.Clone(got), i, i+1)
		if fails(reduced) {
			t.Errorf("removing %d from %v still fails", got[i], got)
		}
	}
}

func TestDDMinKeepsInputWhenNothingCanBeRemoved(t *testing.T) {
	input := numbers(3)
	got := DDMin(input, func(items []int) bool { return len(items) == 3 })
	if !slices.Equal(got, input) {
		t.Errorf("got %v", got)
	}
}

func TestDDMinHandlesSingleItem(t *testing.T) {
	got := DDMin([]int{5}, func([]int) bool { return true })
	if !slices.Equal(got, []int{5}) {
		t.Errorf("got %v", got)
	}
}
