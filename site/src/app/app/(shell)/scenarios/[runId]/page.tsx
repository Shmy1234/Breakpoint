import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function ScenariosDetailPage({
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold m-0">Scenarios: {run.title}</h1>
          <p className="text-sm bp-muted mt-1 mb-0">
            Seed {run.seed}, strategy {run.strategy}, {run.failures.length} minimized reproduction
            {run.failures.length === 1 ? "" : "s"} (simulated).
          </p>
        </div>
        <Link
          href={`/app/timeline/${run.id}`}
          className="text-sm underline"
          style={{ color: "var(--bp-accent)" }}
        >
          Replay reduction in timeline
        </Link>
      </div>

      {run.failures.length === 0 ? (
        <div className="bp-surface rounded-lg p-6 text-sm bp-muted">
          No invariant violations were captured in this run budget. Try{" "}
          <Link
            href="/app/scenarios/ranked-seed-1234-b20"
            className="underline"
            style={{ color: "var(--bp-accent)" }}
          >
            seed 1234 ranked discovery
          </Link>
          .
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {run.failures.map((failure) => (
            <article key={failure.invariant} className="bp-surface rounded-lg p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold font-mono m-0">{failure.invariant}</h2>
                <span className="text-xs font-mono" style={{ color: "var(--bp-accent)" }}>
                  {failure.trigger.Caller} &gt; {failure.trigger.Callee}:{failure.trigger.Kind}
                </span>
              </div>
              <p className="text-sm bp-muted m-0">Violation detail: {failure.detail}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 rounded border bp-divider" style={{ backgroundColor: "var(--bp-bg)" }}>
                  <div className="text-xs font-semibold mb-2">
                    Original workload ({failure.originalOrders.length} orders)
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                    {failure.originalOrders.map((ord) => (
                      <span
                        key={ord.ID}
                        className="px-2 py-0.5 rounded border bp-divider"
                        style={{ backgroundColor: "var(--bp-surface)" }}
                      >
                        {ord.ID}:{ord.SKU}:{ord.Qty}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded border bp-divider" style={{ backgroundColor: "var(--bp-bg)" }}>
                  <div className="text-xs font-semibold mb-2">
                    Minimized reproduction ({failure.minimalOrders.length} order, {failure.minimalFaults.length} fault)
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                    {failure.minimalOrders.map((ord) => (
                      <span
                        key={ord.ID}
                        className="px-2 py-0.5 rounded border"
                        style={{
                          backgroundColor: "var(--bp-warn-soft)",
                          borderColor: "var(--bp-accent)"
                        }}
                      >
                        {ord.ID}:{ord.SKU}:{ord.Qty}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="text-xs font-mono bp-muted pt-2 border-t bp-divider break-all">
                Replay command: <code>{failure.command}</code>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
