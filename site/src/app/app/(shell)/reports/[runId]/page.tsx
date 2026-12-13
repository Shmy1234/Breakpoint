import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportExporter } from "@/components/ui/ReportExporter";
import { loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = loadRunById(runId);
  if (!run) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold m-0">Evidence report: {run.title}</h1>
          <p className="text-sm bp-muted mt-1 mb-0">
            Simulated run evidence exported from the Go engine. CLI: <code className="font-mono">{run.cliCommand}</code>
          </p>
        </div>
        <ReportExporter run={run} />
      </div>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <h2 className="text-lg font-semibold m-0">Campaign results</h2>
        <p className="text-sm m-0">
          Seed {run.seed} &middot; {run.strategy} &middot; {run.distinctFailures} distinct invariant failures
          across {run.experimentsRun} experiments.
          {run.firstFailureIndex != null && ` First failure at experiment ${run.firstFailureIndex}.`}
        </p>
        <div className="flex flex-wrap gap-4 text-sm underline">
          <Link href={`/app/discovery/${run.id}`}>Inspect fault experiments</Link>
          <Link href={`/app/timeline/${run.id}`}>Trace the incident</Link>
        </div>
      </section>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
        <h2 className="text-lg font-semibold m-0">Strategy comparison baseline ({run.comparison[0]?.Seeds} seeds, budget {run.comparisonBudget})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b bp-divider text-xs bp-muted">
                <th className="py-2 pr-4">Strategy</th>
                <th className="py-2 pr-4">Runs with failure</th>
                <th className="py-2 pr-4">Mean to first</th>
                <th className="py-2 pr-4">Mean distinct invariants</th>
              </tr>
            </thead>
            <tbody className="divide-y bp-divider font-mono text-xs">
              {run.comparison.map((row) => (
                <tr key={row.Strategy}>
                  <td className="py-2.5 pr-4 font-semibold">{row.Strategy}</td>
                  <td className="py-2.5 pr-4">
                    {row.Found}/{row.Seeds}
                  </td>
                  <td className="py-2.5 pr-4">{row.MeanToFirst.toFixed(2)}</td>
                  <td className="py-2.5 pr-4">{row.MeanDistinct.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold m-0">Minimized reproductions ({run.failures.length})</h2>
          <Link href={`/app/scenarios/${run.id}`} className="text-xs underline" style={{ color: "var(--bp-accent)" }}>
            Open scenarios
          </Link>
        </div>
        <ul className="m-0 p-0 list-none divide-y bp-divider text-xs font-mono">
          {run.failures.map((f) => (
            <li key={f.invariant} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span>
                {f.invariant}: {f.originalOrders.length} -&gt; {f.minimalOrders.length} orders ({f.trigger.Caller} &gt; {f.trigger.Callee}:{f.trigger.Kind})
              </span>
              <span className="bp-muted">{f.command}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
