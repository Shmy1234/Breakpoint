import React from "react";
import Link from "next/link";
import { ReportExporter } from "@/components/ui/ReportExporter";
import { listRunSummaries, loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default function ReportsIndexPage() {
  const runs = listRunSummaries();
  const featured = loadRunById("ranked-seed-1234-b20") ?? loadRunById(runs[0]?.id || "");
  if (!featured) {
    return <p className="text-sm bp-muted">No seeded reports available.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold m-0">Reliability reports</h1>
          <p className="text-sm bp-muted mt-1 mb-0">
            Simulated strategy baselines across {featured.comparison[0]?.Seeds} seeds (budget {featured.comparisonBudget}) and replay-verified evidence bundles.
          </p>
        </div>
        <ReportExporter run={featured} />
      </div>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
        <h2 className="text-lg font-semibold m-0">Simulated strategy comparison</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b bp-divider text-xs bp-muted">
                <th className="py-2 pr-4">Strategy</th>
                <th className="py-2 pr-4">Runs with failure</th>
                <th className="py-2 pr-4">Mean experiments to first</th>
                <th className="py-2 pr-4">Mean distinct invariants/run</th>
              </tr>
            </thead>
            <tbody className="divide-y bp-divider font-mono text-xs">
              {featured.comparison.map((row) => (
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
        <p className="text-xs bp-muted m-0">
          Ranking uses fixture-specific ownership hints on deliberately planted bugs. These simulated
          figures verify the lab behavior and do not claim a general advantage on external systems.
        </p>
      </section>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <h2 className="text-lg font-semibold m-0">Saved run reports</h2>
        <ul className="m-0 p-0 list-none divide-y bp-divider text-sm">
          {runs.map((run) => (
            <li key={run.id} className="py-2.5 flex items-center justify-between gap-3">
              <Link href={`/app/reports/${run.id}`} className="font-medium hover:underline">
                {run.title}
              </Link>
              <span className="text-xs font-mono bp-muted">
                seed {run.seed} | {run.strategy} | budget {run.budget}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
