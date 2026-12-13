import React from "react";
import Link from "next/link";
import { listRunSummaries, loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default function ScenariosIndexPage() {
  const runs = listRunSummaries();
  const featured = loadRunById("ranked-seed-1234-b20");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold m-0">Minimized failure scenarios</h1>
        <p className="text-sm bp-muted mt-1 mb-0">
          Every reported failure is minimized by delta debugging and replayed from its seed (simulated).
        </p>
      </div>

      {featured && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {featured.failures.map((failure) => (
            <article key={failure.invariant} className="bp-surface rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold font-mono m-0">{failure.invariant}</h2>
                <span
                  className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: "var(--bp-danger-soft)",
                    color: "var(--bp-danger)"
                  }}
                >
                  {failure.trigger.Kind}
                </span>
              </div>
              <p className="text-xs bp-muted m-0">{failure.detail}</p>
              <div className="text-xs font-mono">
                Edge: {failure.trigger.Caller} &gt; {failure.trigger.Callee}
              </div>
              <div className="text-xs font-mono">
                Reduction: {failure.originalOrders.length} -&gt; {failure.minimalOrders.length} order
              </div>
              <code className="text-xs font-mono bp-muted break-all">{failure.command}</code>
              <Link
                href={`/app/scenarios/${featured.id}`}
                className="text-xs font-medium underline mt-auto"
                style={{ color: "var(--bp-accent)" }}
              >
                Inspect full scenario bundle
              </Link>
            </article>
          ))}
        </section>
      )}

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <h2 className="text-lg font-semibold m-0">All seeded scenario bundles</h2>
        <ul className="m-0 p-0 list-none divide-y bp-divider text-sm">
          {runs.map((run) => (
            <li key={run.id} className="py-2.5 flex items-center justify-between gap-3">
              <Link href={`/app/scenarios/${run.id}`} className="font-medium hover:underline">
                {run.title}
              </Link>
              <span className="text-xs font-mono bp-muted">
                {run.distinctFailures} failure{run.distinctFailures === 1 ? "" : "s"} / {run.experimentsRun} exps
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
