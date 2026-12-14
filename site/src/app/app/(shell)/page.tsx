import { Count } from "@/components/ui/Count";
import React from "react";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, FolderKanban, ShieldAlert, Sparkles } from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";
import { getSessionContext } from "@/server/auth";
import { getDb, schema } from "@/server/db";
import { listRunSummaries, loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

function itemHref(kind: string, runId: string | null): string {
  const target = runId || "ranked-seed-1234-b20";
  if (kind === "timeline") {
    return `/app/timeline/${target}`;
  }
  if (kind === "scenario") {
    return `/app/scenarios/${target}`;
  }
  if (kind === "report") {
    return `/app/reports/${target}`;
  }
  return `/app/discovery/${target}`;
}

export default async function DashboardPage() {
  const session = await getSessionContext();
  const db = await getDb();
  const runs = listRunSummaries();
  const featured = loadRunById("ranked-seed-1234-b20");
  const savedItems = session
    ? await db
        .select()
        .from(schema.items)
        .where(eq(schema.items.workspaceId, session.workspaceId))
        .orderBy(desc(schema.items.lastOpenedAt))
    : [];

  const ranked = featured?.comparison.find(row => row.Strategy === "ranked");
  const totalFailures = runs.reduce((acc, r) => acc + r.distinctFailures, 0);
  const totalExperiments = runs.reduce((acc, r) => acc + r.experimentsRun, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold m-0">Workspace dashboard</h1>
          <p className="text-sm bp-muted mt-1 mb-0">
            Simulated checkout. {ranked && `Ranked discovery found failures in ${ranked.Found}/${ranked.Seeds} seeds, averaging ${ranked.MeanToFirst.toFixed(2)} experiments to the first failure.`}
          </p>
        </div>
        <MotionButton
          href="/app/discovery/ranked-seed-1234-b20"
          icon={<ArrowRight className="w-4 h-4" />}
        >
          Inspect seed 1234 campaign
        </MotionButton>
      </div>

      <section
        aria-label="Workspace metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bp-surface rounded-lg p-4 flex flex-col gap-1">
          <span className="text-xs bp-muted">Saved library items</span>
          <span className="text-2xl font-semibold font-mono"><Count value={savedItems.length} /></span>
          <span className="text-xs bp-muted">In your current workspace</span>
        </div>
        <div className="bp-surface rounded-lg p-4 flex flex-col gap-1">
          <span className="text-xs bp-muted">Seeded Go runs</span>
          <span className="text-2xl font-semibold font-mono"><Count value={runs.length} /></span>
          <span className="text-xs bp-muted">Ranked campaigns by seed</span>
        </div>
        <div className="bp-surface rounded-lg p-4 flex flex-col gap-1">
          <span className="text-xs bp-muted">Simulated experiments</span>
          <span className="text-2xl font-semibold font-mono"><Count value={totalExperiments} /></span>
          <span className="text-xs bp-muted">{totalFailures} invariant failures counted across runs</span>
        </div>
        <div className="bp-surface rounded-lg p-4 flex flex-col gap-1">
          <span className="text-xs bp-muted">Minimal reproduction size</span>
          <span className="text-2xl font-semibold font-mono">
            {featured?.failures[0]?.originalOrders.length ?? "N/A"} -&gt;{" "}
            {featured?.failures[0]?.minimalOrders.length ?? "N/A"}
          </span>
          <span className="text-xs bp-muted">Orders per replay-verified failure</span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bp-surface rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold m-0">Recent workspace items</h2>
            <Link
              href="/app/library"
              className="text-xs font-medium underline"
              style={{ color: "var(--bp-accent)" }}
            >
              Open library
            </Link>
          </div>
          {savedItems.length === 0 ? (
            <div className="p-4 rounded-md border bp-divider text-sm bp-muted">
              No saved items yet.{" "}
              <Link href="/app/discovery" className="underline" style={{ color: "var(--bp-accent)" }}>
                Start a fault discovery run
              </Link>
              .
            </div>
          ) : (
            <ul className="m-0 p-0 list-none divide-y bp-divider">
              {savedItems.slice(0, 6).map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={itemHref(item.kind, item.runId)}
                      className="text-sm font-medium hover:underline block truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs bp-muted m-0 truncate">{item.summary}</p>
                  </div>
                  <span
                    className="text-xs font-mono px-2 py-0.5 rounded border shrink-0"
                    style={{
                      backgroundColor: "var(--bp-bg)",
                      borderColor: "var(--bp-divider)"
                    }}
                  >
                    {item.kind}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 bp-surface rounded-lg p-5 flex flex-col gap-4">
          <h2 className="text-lg font-semibold m-0">Quick start</h2>
          <p className="text-sm bp-muted m-0">
            Jump into the core reliability workflows backed by the real Go simulation engine.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/app/discovery/ranked-seed-1234-b20"
              className="p-3 rounded-md border bp-divider flex items-center justify-between gap-3 hover:opacity-90"
              style={{ backgroundColor: "var(--bp-bg)" }}
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <ShieldAlert className="w-4 h-4" style={{ color: "var(--bp-accent)" }} />
                Fault discovery & dependency graph
              </span>
              <ArrowRight className="w-4 h-4 bp-muted" />
            </Link>
            <Link
              href="/app/timeline/ranked-seed-1234-b20"
              className="p-3 rounded-md border bp-divider flex items-center justify-between gap-3 hover:opacity-90"
              style={{ backgroundColor: "var(--bp-bg)" }}
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <FolderKanban className="w-4 h-4" style={{ color: "var(--bp-accent)" }} />
                Incident timeline & reduction replay
              </span>
              <ArrowRight className="w-4 h-4 bp-muted" />
            </Link>
            <Link
              href="/app/ask"
              className="p-3 rounded-md border bp-divider flex items-center justify-between gap-3 hover:opacity-90"
              style={{ backgroundColor: "var(--bp-bg)" }}
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <Sparkles className="w-4 h-4" style={{ color: "var(--bp-accent)" }} />
                Ask Incident Copilot (Ctrl+J)
              </span>
              <ArrowRight className="w-4 h-4 bp-muted" />
            </Link>
          </div>
          <div className="text-xs font-mono bp-muted pt-2 border-t bp-divider">
            CLI local replay: <code>go run ./cmd/breakpoint demo</code>
          </div>
        </section>
      </div>
    </div>
  );
}
