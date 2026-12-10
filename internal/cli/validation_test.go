package cli

import "testing"

func TestInvalidCampaignSizesReturnUsage(t *testing.T) {
	cases := [][]string{
		{"discover", "-orders", "-1"},
		{"discover", "-orders", "10001"},
		{"discover", "-budget", "-1"},
		{"compare", "-repeats", "-1"},
		{"compare", "-repeats", "0"},
		{"compare", "-repeats", "1001"},
		{"compare", "-orders", "-1"},
		{"compare", "-budget", "-1"},
	}
	for _, args := range cases {
		t.Run(args[0]+args[1]+args[2], func(t *testing.T) {
			if code, _, errOut := run(t, args...); code != exitUsage || errOut == "" {
				t.Fatalf("%v: exit %d: %s", args, code, errOut)
			}
		})
	}
}
