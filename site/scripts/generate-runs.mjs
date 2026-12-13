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
  return [
    { count: originalOrders.length, orders: originalOrders.map((o) => o.ID) },
    { count: minimalOrders.length, orders: minimalOrders.map((o) => o.ID) }
  ];
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const existing of fs.readdirSync(outDir)) {
    if (existing.endsWith(".json")) {
      fs.unlinkSync(path.join(outDir, existing));
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "breakpoint-runs-"));
  const goBin = resolveGoBinary();
  const engineBin = buildEngine(goBin, tmpDir);
  const manifest = [];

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
      const firstFailIdx = experiments.findIndex(
        (e) => Array.isArray(e.Violations) && e.Violations.length > 0
      );
      const record = {
        id: slug,
        title: `Ranked discovery - seed ${seed}`,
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
    console.log(`Generated ${manifest.length} engine-native runs in ${outDir}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
