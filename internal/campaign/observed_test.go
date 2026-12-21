package campaign

import (
	"reflect"
	"slices"
	"testing"
)

func TestObservedSchedules(t *testing.T) {
	counts := []int{1, 3, 2}
	got := ObservedSchedules(counts, 17)
	if !reflect.DeepEqual(got, ObservedSchedules(counts, 17)) {
		t.Fatal("not repeatable")
	}
	if reflect.DeepEqual(got[Random], ObservedSchedules(counts, 18)[Random]) {
		t.Fatal("seed ignored")
	}
	want := []int{0, 1, 2, 3, 4, 5}
	if !slices.Equal(got[Exhaustive], want) {
		t.Fatal(got)
	}
	for _, strategy := range Strategies() {
		ids := slices.Clone(got[strategy])
		slices.Sort(ids)
		if !slices.Equal(ids, want) {
			t.Fatal(strategy, ids)
		}
	}
	for i, id := range got[Ranked] {
		if counts[id/2] != 3-i/2 {
			t.Fatal("frequency order", got)
		}
	}
	if !slices.Equal(ObservedSchedules([]int{1, 1, 1}, 17)[Ranked], got[Random]) {
		t.Fatal("ties must be blind")
	}
}
