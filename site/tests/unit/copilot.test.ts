import { describe, expect, it } from "vitest";
import {
  buildGroundedStubAnswer,
  buildNextFaultSuggestion,
  checkRateLimit,
  consumeDailyUsage,
  currentUtcDayKey
} from "@/server/ai/copilot";
import { getDb, schema } from "@/server/db";
import { folderBelongsToWorkspace, wouldCreateFolderCycle } from "@/server/library/validate";
import { loadRunById } from "@/server/runs/loader";

describe("incident copilot domain grounding and limits", () => {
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

  it("atomically enforces daily copilot cap under concurrent requests", async () => {
    process.env.DATABASE_URL = "pglite://:memory:";
    const subject = `test-concurrent-cap-${Date.now()}`;
    const now = new Date("2026-12-13T12:00:00.000Z");
    const results = await Promise.all([
      consumeDailyUsage(subject, 2, now),
      consumeDailyUsage(subject, 2, now),
      consumeDailyUsage(subject, 2, now),
      consumeDailyUsage(subject, 2, now),
      consumeDailyUsage(subject, 2, now)
    ]);
    const allowedCount = results.filter((r) => r.allowed).length;
    expect(allowedCount).toBe(2);
    expect(results.filter((r) => !r.allowed).length).toBe(3);
  });

  it("atomically enforces per-IP rate limits under concurrent requests", async () => {
    process.env.DATABASE_URL = "pglite://:memory:";
    const bucket = `test-ip-bucket-${Date.now()}`;
    const now = new Date("2026-12-13T12:00:00.000Z");
    const results = await Promise.all([
      checkRateLimit(bucket, 2, now),
      checkRateLimit(bucket, 2, now),
      checkRateLimit(bucket, 2, now),
      checkRateLimit(bucket, 2, now)
    ]);
    expect(results.filter(Boolean).length).toBe(2);
  });

  it("rejects cross-workspace folder references and folder cycles", async () => {
    process.env.DATABASE_URL = "pglite://:memory:";
    const db = await getDb();
    const suffix = String(Date.now());
    await db.insert(schema.user).values([
      { id: `u1-${suffix}`, name: "U1", email: `u1-${suffix}@test.local` },
      { id: `u2-${suffix}`, name: "U2", email: `u2-${suffix}@test.local` }
    ]);
    await db.insert(schema.workspaces).values([
      { id: `w1-${suffix}`, ownerId: `u1-${suffix}`, name: "W1" },
      { id: `w2-${suffix}`, ownerId: `u2-${suffix}`, name: "W2" }
    ]);
    await db.insert(schema.folders).values([
      { id: `f-root-${suffix}`, workspaceId: `w1-${suffix}`, parentId: null, name: "Root" },
      { id: `f-child-${suffix}`, workspaceId: `w1-${suffix}`, parentId: `f-root-${suffix}`, name: "Child" },
      { id: `f-other-${suffix}`, workspaceId: `w2-${suffix}`, parentId: null, name: "Other" }
    ]);

    expect(await folderBelongsToWorkspace(`f-root-${suffix}`, `w1-${suffix}`)).toBe(true);
    expect(await folderBelongsToWorkspace(`f-other-${suffix}`, `w1-${suffix}`)).toBe(false);
    expect(await wouldCreateFolderCycle(`f-root-${suffix}`, `f-root-${suffix}`, `w1-${suffix}`)).toBe(true);
    expect(await wouldCreateFolderCycle(`f-root-${suffix}`, `f-child-${suffix}`, `w1-${suffix}`)).toBe(true);
    expect(await wouldCreateFolderCycle(`f-child-${suffix}`, null, `w1-${suffix}`)).toBe(false);
  });
});
