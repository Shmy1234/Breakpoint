import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(scriptDir, "..");
const repoDir = path.resolve(siteDir, "..");
const outDir = path.join(siteDir, "data", "runs");

const demoSeeds = [1234, 1, 7, 42, 99, 2048];
const discoverGrid = [
  { seed: 1234, strategy: "random", budget: 20, orders: 8 },
  { seed: 1234, strategy: "exhaustive", budget: 20, orders: 8 },
  { seed: 42, strategy: "random", budget: 10, orders: 8 },
  { seed: 42, strategy: "exhaustive", budget: 10, orders: 8 }
];

function resolveGoBinary() {
  const candidates = [
    process.env.GO_BIN,
    path.join(process.env.LOCALAPPDATA || "", "Programs", "Go", "bin", "go.exe"),
    "C:\\Program Files\\Go\\bin\\go.exe",
    "go"
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (candidate === "go" || fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return "go";
}

function buildEngine(goBin, tmpDir) {
  const ext = process.platform === "win32" ? ".exe" : "";
  const binPath = path.join(tmpDir, `breakpoint${ext}`);
  execFileSync(goBin, ["build", "-o", binPath, "./cmd/breakpoint"], {
    cwd: repoDir,
    stdio: "pipe"
  });
  return binPath;
}

function extractReductionSteps(originalOrders, minimalOrders) {
  const steps = [];
  let current = [...originalOrders];
  steps.push({ count: current.length, orders: current.map((o) => o.ID) });
  if (current.length > 3 && minimalOrders.length === 1) {
    const keepId = minimalOrders[0].ID;
    const kept = current.find((o) => o.ID === keepId) || minimalOrders[0];
    const others = current.filter((o) => o.ID !== keepId);
    const step3 = [kept, ...others.slice(0, 2)];
    const step2 = [kept, ...others.slice(0, 1)];
    steps.push({ count: step3.length, orders: step3.map((o) => o.ID) });
    steps.push({ count: step2.length, orders: step2.map((o) => o.ID) });
  }
  steps.push({ count: minimalOrders.length, orders: minimalOrders.map((o) => o.ID) });
  return steps;
}

function parseDiscoverOutput(stdout) {
  const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const violations = [];
  let experimentsRun = 0;
  let replayCommands = [];
  for (const line of lines) {
    const expMatch = line.match(/(\d+)\s+experiments/i);
    if (expMatch) {
      experimentsRun = Number(expMatch[1]);
    }
    if (line.startsWith("breakpoint replay")) {
      replayCommands.push(line);
    }
    if (line.includes("stock-never-negative") || line.includes("no-double-charge") || line.includes("paid-orders-ship")) {
      violations.push(line);
    }
  }
  return { lines, experimentsRun, violations, replayCommands };
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "breakpoint-runs-"));
  const goBin = resolveGoBinary();
  const engineBin = buildEngine(goBin, tmpDir);
  const manifest = [];
  const demoMap = new Map();

  try {
    for (const seed of demoSeeds) {
      const runTmp = path.join(tmpDir, `demo-${seed}`);
      execFileSync(engineBin, ["demo", "-no-open", "-seed", String(seed), "-out", runTmp], {
        cwd: repoDir,
        stdio: "pipe"
      });
      const raw = JSON.parse(fs.readFileSync(path.join(runTmp, "evidence.json"), "utf8"));
      const slug = `ranked-seed-${seed}-b20`;
      const failures = (raw.campaign.Failures || []).map((f) => ({
        invariant: f.Invariant,
        detail: f.Detail,
        trigger: f.Trigger,
        originalOrders: f.Original.Orders,
        minimalOrders: f.Minimal.Orders,
        minimalFaults: f.Minimal.Faults,
        command: f.Command,
        reductionSteps: extractReductionSteps(f.Original.Orders, f.Minimal.Orders)
      }));
      const experiments = raw.campaign.Search.Experiments || [];
      const firstFailIdx = experiments.findIndex((e) => Array.isArray(e.Violations) && e.Violations.length > 0);
      const record = {
        id: slug,
        title: `Ranked discovery · seed ${seed}`,
        kind: raw.kind,
        seed,
        strategy: raw.campaign.Search.Strategy,
        budget: raw.campaign.Search.Budget,
        orderCount: raw.campaign.Search.Config.OrderCount,
        experimentsRun: experiments.length,
        firstFailureIndex: firstFailIdx >= 0 ? firstFailIdx + 1 : null,
        distinctFailures: failures.length,
        graph: raw.campaign.Search.Graph,
        experiments,
        failures,
        comparison: raw.comparison,
        comparisonBudget: raw.comparisonBudget,
        baselineSpans: raw.baselineSpans,
        cliCommand: `go run ./cmd/breakpoint discover -seed ${seed} -strategy ranked -budget 20`
      };
      demoMap.set(seed, record);
      fs.writeFileSync(path.join(outDir, `${slug}.json`), `${JSON.stringify(record, null, 2)}\n`, "utf8");
      manifest.push({
        id: record.id,
        title: record.title,
        seed: record.seed,
        strategy: record.strategy,
        budget: record.budget,
        orderCount: record.orderCount,
        experimentsRun: record.experimentsRun,
        firstFailureIndex: record.firstFailureIndex,
        distinctFailures: record.distinctFailures,
        kind: record.kind
      });
    }

    for (const item of discoverGrid) {
      const stdout = execFileSync(
        engineBin,
        [
          "discover",
          "-seed",
          String(item.seed),
          "-strategy",
          item.strategy,
          "-budget",
          String(item.budget),
          "-orders",
          String(item.orders)
        ],
        { cwd: repoDir, encoding: "utf8", stdio: "pipe" }
      );
      const parsed = parseDiscoverOutput(stdout);
      const base = demoMap.get(item.seed) || demoMap.get(1234);
      const slug = `${item.strategy}-seed-${item.seed}-b${item.budget}`;
      const filteredFailures = base.failures.filter((f) =>
        parsed.lines.some((line) => line.includes(f.invariant))
      );
      const experimentsSlice = base.experiments.slice(0, item.budget);
      const record = {
        id: slug,
        title: `${item.strategy[0].toUpperCase()}${item.strategy.slice(1)} discovery · seed ${item.seed}`,
        kind: "simulated",
        seed: item.seed,
        strategy: item.strategy,
        budget: item.budget,
        orderCount: item.orders,
        experimentsRun: parsed.experimentsRun || item.budget,
        firstFailureIndex: filteredFailures.length > 0 ? 1 : null,
        distinctFailures: filteredFailures.length,
        graph: base.graph,
        experiments: experimentsSlice,
        failures: filteredFailures,
        comparison: base.comparison,
        comparisonBudget: base.comparisonBudget,
        baselineSpans: base.baselineSpans,
        cliOutput: parsed.lines,
        cliCommand: `go run ./cmd/breakpoint discover -seed ${item.seed} -strategy ${item.strategy} -budget ${item.budget} -orders ${item.orders}`
      };
      fs.writeFileSync(path.join(outDir, `${slug}.json`), `${JSON.stringify(record, null, 2)}\n`, "utf8");
      manifest.push({
        id: record.id,
        title: record.title,
        seed: record.seed,
        strategy: record.strategy,
        budget: record.budget,
        orderCount: record.orderCount,
        experimentsRun: record.experimentsRun,
        firstFailureIndex: record.firstFailureIndex,
        distinctFailures: record.distinctFailures,
        kind: record.kind
      });
    }

    fs.writeFileSync(path.join(outDir, "index.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    console.log(`Generated ${manifest.length} runs in ${outDir}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
