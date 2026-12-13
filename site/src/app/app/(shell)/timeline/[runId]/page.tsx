import React from "react";
import { notFound } from "next/navigation";
import { TimelineWorkbench } from "@/components/ui/TimelineWorkbench";
import { loadRunById } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function TimelineDetailPage({
  params
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const run = loadRunById(runId);
  if (!run) {
    notFound();
  }
  return <TimelineWorkbench run={run} />;
}
