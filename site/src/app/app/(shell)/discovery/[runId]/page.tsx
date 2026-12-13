import React from "react";
import { notFound } from "next/navigation";
import { DiscoveryWorkbench } from "@/components/ui/DiscoveryWorkbench";
import { listRunSummaries, loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function DiscoveryDetailPage({
  params
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = loadRunById(runId);
  if (!run) {
    notFound();
  }
  return <DiscoveryWorkbench run={run} allRuns={listRunSummaries()} />;
}
