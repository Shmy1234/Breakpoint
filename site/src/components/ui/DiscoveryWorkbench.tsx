"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Filter } from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";
import type { BreakpointRun, RunSummary } from "@/server/runs/types";

interface DiscoveryWorkbenchProps {
  run: BreakpointRun;
  allRuns: RunSummary[];
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  client: { x: 70, y: 120 },
  orders: { x: 240, y: 120 },
  inventory: { x: 450, y: 45 },
  payments: { x: 450, y: 120 },
  shipping: { x: 450, y: 195 },
  notifications: { x: 240, y: 215 },
  fraud: { x: 640, y: 120 }
};

export function DiscoveryWorkbench({ run, allRuns }: DiscoveryWorkbenchProps) {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [violationsOnly, setViolationsOnly] = useState(false);
  const [pickSeed, setPickSeed] = useState(String(run.seed));
  const [pickStrategy, setPickStrategy] = useState(run.strategy);

  const implicatedEdges = useMemo(() => {
    const set = new Set<string>();
    for (const f of run.failures) {
      set.add(`${f.trigger.Caller}>${f.trigger.Callee}`);
    }
    return set;
  }, [run.failures]);

  const filteredExperiments = useMemo(() => {
    return run.experiments.filter((exp) => {
      if (violationsOnly && (!exp.Violations || exp.Violations.length === 0)) {
        return false;
      }
      if (
        selectedService &&
        exp.Fault.Caller !== selectedService &&
        exp.Fault.Callee !== selectedService
      ) {
        return false;
      }
      return true;
    });
  }, [run.experiments, violationsOnly, selectedService]);

  const availableSeeds = useMemo(
    () => Array.from(new Set(allRuns.map((r) => r.seed))).sort((a, b) => a - b),
    [allRuns]
  );

  async function openMatchingRun(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(
      `/api/runs?seed=${encodeURIComponent(pickSeed)}&strategy=${encodeURIComponent(pickStrategy)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data.run?.id) {
        router.push(`/app/discovery/${data.run.id}`);
      }
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold m-0">Fault discovery: {run.title}</h1>
          <p className="text-sm bp-muted mt-1 mb-0">
            Simulated checkout run (seed {run.seed}, strategy {run.strategy}, budget {run.budget}).{" "}
            {run.distinctFailures} distinct invariant failure{run.distinctFailures === 1 ? "" : "s"} in{" "}
            {run.experimentsRun} experiments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MotionButton
            href={`/app/timeline/${run.id}`}
            variant="secondary"
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Open incident timeline
          </MotionButton>
        </div>
      </div>

      <form
        onSubmit={openMatchingRun}
        className="bp-surface rounded-lg p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="pick-strategy" className="text-xs bp-muted">
            Strategy
          </label>
          <select
            id="pick-strategy"
            value={pickStrategy}
            onChange={(e) => setPickStrategy(e.target.value)}
            className="min-h-11 px-3 rounded-md border text-sm"
            style={{
              backgroundColor: "var(--bp-bg)",
              borderColor: "var(--bp-divider)",
              color: "var(--bp-text)"
            }}
          >
            <option value="ranked">ranked</option>
            <option value="random">random</option>
            <option value="exhaustive">exhaustive</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="pick-seed" className="text-xs bp-muted">
            Seed
          </label>
          <select
            id="pick-seed"
            value={pickSeed}
            onChange={(e) => setPickSeed(e.target.value)}
            className="min-h-11 px-3 rounded-md border text-sm font-mono"
            style={{
              backgroundColor: "var(--bp-bg)",
              borderColor: "var(--bp-divider)",
              color: "var(--bp-text)"
            }}
          >
            {availableSeeds.map((seed) => (
              <option key={seed} value={String(seed)}>
                {seed}
              </option>
            ))}
          </select>
        </div>
        <MotionButton type="submit">Open pre-computed run</MotionButton>
        <span className="text-xs bp-muted ml-auto font-mono">{run.cliCommand}</span>
      </form>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold m-0">Trace-derived dependency graph</h2>
            <p className="text-xs bp-muted m-0">
              Select a service to filter experiments. Highlighted edges triggered replay-verified failures.
            </p>
          </div>
          {selectedService && (
            <button
              type="button"
              onClick={() => setSelectedService(null)}
              className="text-xs underline cursor-pointer"
              style={{ color: "var(--bp-accent)" }}
            >
              Clear filter ({selectedService})
            </button>
          )}
        </div>

        <div className="rounded-md border bp-divider p-3 overflow-x-auto" style={{ backgroundColor: "var(--bp-bg)" }}>
          <svg
            viewBox="0 0 720 260"
            className="w-full min-w-[540px] h-auto"
            role="group"
            aria-label="Checkout service dependency graph"
          >
            {run.graph.Edges.map((edge) => {
              const from = NODE_POSITIONS[edge.Caller] || { x: 100, y: 120 };
              const to = NODE_POSITIONS[edge.Callee] || { x: 300, y: 120 };
              const edgeKey = `${edge.Caller}>${edge.Callee}`;
              const implicated = implicatedEdges.has(edgeKey);
              const active =
                !selectedService ||
                selectedService === edge.Caller ||
                selectedService === edge.Callee;
              return (
                <g key={edgeKey} opacity={active ? 1 : 0.25}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={implicated ? "var(--bp-accent)" : "var(--bp-divider)"}
                    strokeWidth={implicated ? 3 : 1.75}
                    strokeDasharray={implicated ? "6 4" : undefined}
                  />
                  <text
                    x={(from.x + to.x) / 2}
                    y={(from.y + to.y) / 2 - 6}
                    textAnchor="middle"
                    fill={implicated ? "var(--bp-accent)" : "var(--bp-text-secondary)"}
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {edge.Calls} calls
                  </text>
                </g>
              );
            })}

            {run.graph.Services.map((svc) => {
              const pos = NODE_POSITIONS[svc] || { x: 120, y: 120 };
              const selected = selectedService === svc;
              return (
                <g
                  key={svc}
                  role="button"
                  tabIndex={0}
                  aria-label={`Filter by service ${svc}`}
                  onClick={() => setSelectedService(selected ? null : svc)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedService(selected ? null : svc);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={pos.x - 52}
                    y={pos.y - 20}
                    width="104"
                    height="40"
                    rx="6"
                    fill="var(--bp-surface)"
                    stroke={selected ? "var(--bp-accent)" : "var(--bp-divider)"}
                    strokeWidth={selected ? 2.5 : 1.5}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 5}
                    textAnchor="middle"
                    fill="var(--bp-text)"
                    fontSize="13"
                    fontWeight={selected ? 600 : 500}
                  >
                    {svc}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold m-0">
            Experiment ledger ({filteredExperiments.length})
          </h2>
          <button
            type="button"
            onClick={() => setViolationsOnly((prev) => !prev)}
            aria-pressed={violationsOnly}
            className="inline-flex items-center gap-2 min-h-11 px-3 rounded-md border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: violationsOnly ? "var(--bp-warn-soft)" : "var(--bp-bg)",
              borderColor: violationsOnly ? "var(--bp-accent)" : "var(--bp-divider)",
              color: violationsOnly ? "var(--bp-accent)" : "var(--bp-text)"
            }}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Violations only</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b bp-divider text-xs bp-muted">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Edge</th>
                <th className="py-2 pr-3">Fault</th>
                <th className="py-2 pr-3">Outcome (simulated)</th>
              </tr>
            </thead>
            <tbody className="divide-y bp-divider">
              {filteredExperiments.map((exp, idx) => {
                const hasViolation = Array.isArray(exp.Violations) && exp.Violations.length > 0;
                return (
                  <tr key={`${exp.Fault.Caller}-${exp.Fault.Callee}-${exp.Fault.Kind}-${idx}`}>
                    <td className="py-2.5 pr-3 font-mono text-xs bp-muted">{idx + 1}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {exp.Fault.Caller} &gt; {exp.Fault.Callee}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{exp.Fault.Kind}</td>
                    <td className="py-2.5 pr-3">
                      {hasViolation ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-xs font-mono px-2 py-0.5 rounded"
                            style={{
                              backgroundColor: "var(--bp-danger-soft)",
                              color: "var(--bp-danger)"
                            }}
                          >
                            {exp.Violations?.[0]?.Invariant}
                          </span>
                          <span className="text-xs bp-muted">{exp.Violations?.[0]?.Detail}</span>
                          <Link
                            href={`/app/scenarios/${run.id}`}
                            className="text-xs underline ml-auto"
                            style={{ color: "var(--bp-accent)" }}
                          >
                            View reproduction
                          </Link>
                        </div>
                      ) : (
                        <span className="text-xs" style={{ color: "var(--bp-ok)" }}>
                          No invariant broken
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
