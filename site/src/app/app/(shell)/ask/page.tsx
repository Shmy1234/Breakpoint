import React from "react";
import { AskPanel } from "@/components/ai/AskPanel";
import { getSessionContext } from "@/server/auth";
import { listRunSummaries } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function AskPage() {
  const runs = listRunSummaries();
  const session = await getSessionContext();
  return (
    <div className="max-w-3xl flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold m-0">Ask Breakpoint Incident Copilot</h1>
        <p className="text-sm bp-muted mt-1 mb-0">
          Summarize an incident chronology and get the next fault to test, grounded in real simulated
          Go engine evidence with clickable citations.
        </p>
      </div>
      <div className="bp-surface rounded-lg p-5">
        <AskPanel
          runs={runs}
          defaultRunId={runs[0]?.id || "ranked-seed-1234-b20"}
          isGuest={session?.user.isGuest ?? true}
          turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || ""}
        />
      </div>
    </div>
  );
}
