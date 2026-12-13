import { describe, expect, it } from "vitest";
import {
  buildGroundedStubAnswer,
  buildNextFaultSuggestion,
  consumeDailyUsage,
  currentUtcDayKey
} from "@/server/ai/copilot";
import { loadRunById } from "@/server/runs/loader";

describe("incident copilot domain grounding", () => {
  it("summarizes real simulated failures with clickable citations", () => {
    const run = loadRunById("ranked-seed-1234-b20");
    expect(run).not.toBeNull();
    const res = buildGroundedStubAnswer("Summarize the chronology and compare strategies", run!);
    expect(res.answer).toContain("stock-never-negative");
    expect(res.answer).toContain("no-double-charge");
    expect(res.answer).toContain("paid-orders-ship");
    expect(res.answer).toContain("20/20");
    expect(res.citations.length).toBeGreaterThanOrEqual(4);
    expect(res.citations.some((c) => c.href.startsWith("/app/scenarios/"))).toBe(true);
    expect(res.citations.some((c) => c.href.startsWith("/app/timeline/"))).toBe(true);
  });

  it("suggests an untried fault pair on the dependency graph", () => {
    const run = loadRunById("ranked-seed-1234-b20");
    expect(run).not.toBeNull();
    const suggestion = buildNextFaultSuggestion(run!);
    expect(suggestion.edge).toContain(">");
    expect(["latency", "partition", "crash", "error"]).toContain(suggestion.kind);
    expect(suggestion.rationale.length).toBeGreaterThan(20);
  });

  it("formats UTC day key consistently", () => {
    expect(currentUtcDayKey(new Date("2026-12-13T18:45:00.000Z"))).toBe("2026-12-13");
  });

  it("enforces daily copilot request cap in Postgres", async () => {
    process.env.DATABASE_URL = "pglite://:memory:";
    const subject = `test-cap-${Date.now()}`;
    const first = await consumeDailyUsage(subject, 2, new Date("2026-12-13T12:00:00.000Z"));
    const second = await consumeDailyUsage(subject, 2, new Date("2026-12-13T12:01:00.000Z"));
    const third = await consumeDailyUsage(subject, 2, new Date("2026-12-13T12:02:00.000Z"));
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});
