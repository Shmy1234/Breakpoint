package cli

import (
	"strings"
	"testing"
)

func TestScheduleCounts(t *testing.T) {
	for _, raw := range []string{"[]", "[0]", "[-1]", "[1.5]", `{"owner":true}`} {
		if code, _, _ := run(t, "schedule", "-counts", raw); code != exitUsage {
			t.Fatal(raw)
		}
	}
	code, out, errOut := run(t, "schedule", "-counts", "[2,1]", "-seed", "7")
	if code != exitOK || !strings.Contains(out, `"exhaustive":[0,1,2,3]`) {
		t.Fatal(code, out, errOut)
	}
}
