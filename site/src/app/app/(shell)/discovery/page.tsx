import React from "react";
import { DiscoveryWorkbench } from "@/components/ui/DiscoveryWorkbench";
import { listRunSummaries, loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default function DiscoveryIndexPage() {
  const allRuns = listRunSummaries();
  const run = loadRunById("ranked-seed-1234-b20") ?? loadRunById(allRuns[0]?.id || "");
  if (!run) {
    return <p className="text-sm bp-muted">No seeded runs found.</p>;
  }
  return <DiscoveryWorkbench run={run} allRuns={allRuns} />;
}
