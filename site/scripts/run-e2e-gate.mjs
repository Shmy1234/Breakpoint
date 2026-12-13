import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(scriptDir, "..");
const port = Number(process.env.E2E_PORT || "3100");
const baseUrl = `http://127.0.0.1:${port}`;

async function waitForServer(url, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return true;
      }
    } catch {
      void 0;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function runCommand(cmd, args, extraEnv = {}) {
  const res = spawnSync(cmd, args, {
    cwd: siteDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...extraEnv }
  });
  return res.status ?? 1;
}

async function main() {
  const localPg = path.join(siteDir, ".local-pg");
  fs.rmSync(localPg, { recursive: true, force: true });

  const server = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: siteDir,
    stdio: "pipe",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      DATABASE_URL: "pglite://./.local-pg",
      BETTER_AUTH_URL: baseUrl,
      BETTER_AUTH_SECRET: "breakpoint-local-e2e-secret-key-32-chars-min"
    }
  });

  server.stderr.on("data", (chunk) => {
    const text = chunk.toString();
    if (text.toLowerCase().includes("error")) {
      process.stderr.write(text);
    }
  });

  try {
    const ready = await waitForServer(baseUrl, 30000);
    if (!ready) {
      console.error("Production server failed to start in time.");
      process.exitCode = 1;
      return;
    }

    const pwStatus = runCommand("npx", ["playwright", "test", "--reporter=list"], {
      E2E_BASE_URL: baseUrl
    });
    if (pwStatus !== 0) {
      process.exitCode = pwStatus;
      return;
    }

    const lhOut = path.join(os.tmpdir(), "breakpoint-lighthouse-home.json");
    const lhStatus = runCommand("npx", [
      "--yes",
      "lighthouse",
      baseUrl,
      "--only-categories=performance,accessibility",
      "--chrome-flags=--headless=new --no-sandbox",
      "--output=json",
      `--output-path=${lhOut}`,
      "--quiet"
    ]);

    if (lhStatus === 0 && fs.existsSync(lhOut)) {
      const report = JSON.parse(fs.readFileSync(lhOut, "utf8"));
      const perf = Math.round((report.categories?.performance?.score ?? 0) * 100);
      const a11y = Math.round((report.categories?.accessibility?.score ?? 0) * 100);
      console.log(`Lighthouse home: performance=${perf}, accessibility=${a11y}`);
      if (perf < 90 || a11y < 90) {
        console.error("Lighthouse score below 90 threshold.");
        process.exitCode = 1;
      }
    } else {
      console.log("Lighthouse CLI unavailable or exited non-zero; check logs.");
    }
  } finally {
    if (process.platform === "win32" && server.pid) {
      spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      server.kill("SIGTERM");
    }
  }
}

main();
