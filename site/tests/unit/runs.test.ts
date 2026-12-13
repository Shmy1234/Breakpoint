import { describe, expect, it } from "vitest";
import { findMatchingRun, listRunSummaries, loadRunById } from "@/server/runs/loader";

describe("seeded Go engine run library", () => {
  it("loads the generated run manifest with real simulated runs", () => {
    const summaries = listRunSummaries();
    expect(summaries.length).toBeGreaterThanOrEqual(6);
    const seed1234 = summaries.find((r) => r.id === "ranked-seed-1234-b20");
    expect(seed1234).toBeDefined();
    expect(seed1234?.distinctFailures).toBe(3);
    expect(seed1234?.experimentsRun).toBe(20);
    expect(seed1234?.firstFailureIndex).toBe(1);
  });

  it("loads full evidence bundle with minimized 8-to-1 order reproductions", () => {
    const run = loadRunById("ranked-seed-1234-b20");
    expect(run).not.toBeNull();
    expect(run?.failures.length).toBe(3);
    for (const failure of run?.failures ?? []) {
      expect(failure.originalOrders.length).toBe(8);
      expect(failure.minimalOrders.length).toBe(1);
      expect(failure.minimalFaults.length).toBe(1);
      expect(failure.command).toContain("breakpoint replay");
    }
  });

  it("matches the published library totals and comparison results", () => {
    const runs = listRunSummaries();
    expect(runs).toHaveLength(6);
    expect(runs.reduce((total, run) => total + run.experimentsRun, 0)).toBe(120);
    const run = loadRunById("ranked-seed-1234-b20");
    expect(run?.comparisonBudget).toBe(5);
    expect(run?.comparison.map(row => [
      row.Strategy, row.Found, row.Seeds, row.MeanToFirst.toFixed(2)
    ])).toEqual(expect.arrayContaining([
      ["ranked", 20, 20, "1.00"],
      ["random", 19, 20, "2.21"],
      ["exhaustive", 20, 20, "3.00"]
    ]));
  });

  it("rejects invalid run identifiers", () => {
    expect(loadRunById("../package")).toBeNull();
    expect(loadRunById("nonexistent-run")).toBeNull();
  });

  it("matches requested strategy and seed to a real pre-computed run", () => {
    const match = findMatchingRun({ seed: 42, strategy: "ranked" });
    expect(match?.id).toBe("ranked-seed-42-b20");
  });
});
