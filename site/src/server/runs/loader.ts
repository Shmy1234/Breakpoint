import fs from "node:fs";
import path from "node:path";
import type { BreakpointRun, RunSummary } from "./types";

function resolveRunsDir(): string {
  const candidates = [
    path.join(process.cwd(), "data", "runs"),
    path.join(process.cwd(), "site", "data", "runs")
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return candidates[0];
}

let cachedSummaries: RunSummary[] | null = null;
const cachedRuns = new Map<string, BreakpointRun>();

export function listRunSummaries(): RunSummary[] {
  if (cachedSummaries) {
    return cachedSummaries;
  }
  const indexPath = path.join(resolveRunsDir(), "index.json");
  if (!fs.existsSync(indexPath)) {
    return [];
  }
  cachedSummaries = JSON.parse(fs.readFileSync(indexPath, "utf8")) as RunSummary[];
  return cachedSummaries;
}

export function loadRunById(id: string): BreakpointRun | null {
  if (!/^[a-z0-9-]+$/i.test(id)) {
    return null;
  }
  if (cachedRuns.has(id)) {
    return cachedRuns.get(id) ?? null;
  }
  const filePath = path.join(resolveRunsDir(), `${id}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as BreakpointRun;
  cachedRuns.set(id, parsed);
  return parsed;
}

export function loadAllRuns(): BreakpointRun[] {
  return listRunSummaries()
    .map((summary) => loadRunById(summary.id))
    .filter((run): run is BreakpointRun => run !== null);
}

export function findMatchingRun(params: {
  seed?: number;
  strategy?: string;
  budget?: number;
}): BreakpointRun | null {
  const runs = loadAllRuns();
  if (runs.length === 0) {
    return null;
  }
  const exact = runs.find(
    (r) =>
      (params.seed === undefined || r.seed === params.seed) &&
      (params.strategy === undefined || r.strategy === params.strategy) &&
      (params.budget === undefined || r.budget === params.budget)
  );
  if (exact) {
    return exact;
  }
  const byStrategyAndSeed = runs.find(
    (r) =>
      (params.strategy === undefined || r.strategy === params.strategy) &&
      (params.seed === undefined || r.seed === params.seed)
  );
  if (byStrategyAndSeed) {
    return byStrategyAndSeed;
  }
  const byStrategy = runs.find((r) => params.strategy && r.strategy === params.strategy);
  return byStrategy ?? runs[0];
}
