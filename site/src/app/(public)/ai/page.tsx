import React from "react";
import Link from "next/link";

export default function AiDisclosurePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-5">
      <h1 className="text-3xl font-semibold m-0">Breakpoint Incident Copilot</h1>
      <p className="text-sm leading-relaxed bp-muted m-0">
        The Incident Copilot summarizes simulated incident chronologies and suggests the next untried fault
        to investigate, citing exact invariants, dependency edges, and minimized replay commands from the
        selected run.
      </p>
      <div className="bp-surface rounded-lg p-5 flex flex-col gap-3 text-sm">
        <h2 className="text-lg font-semibold m-0">What the copilot sees</h2>
        <ul className="m-0 pl-5 flex flex-col gap-1.5 bp-muted">
          <li>Your question and the selected run&apos;s JSON evidence bundle (graph edges, experiments, minimized failures, and baseline strategy comparison).</li>
          <li>It never executes faults on a live server and never reads other users&apos; workspaces.</li>
          <li>All reliability figures are simulated on the bundled checkout fixture.</li>
        </ul>
      </div>
      <div className="bp-surface rounded-lg p-5 flex flex-col gap-3 text-sm">
        <h2 className="text-lg font-semibold m-0">Limits and fallback</h2>
        <ul className="m-0 pl-5 flex flex-col gap-1.5 bp-muted">
          <li>Signed-in accounts receive 20 copilot requests per UTC day.</li>
          <li>The shared guest demo account shares 50 copilot requests per UTC day.</li>
          <li>When the cap is reached or no OpenAI API key is configured, the deterministic local evidence summarizer or direct timeline and scenario views remain fully usable.</li>
        </ul>
      </div>
      <div className="pt-2">
        <Link href="/api/auth/guest?next=/app/ask" className="text-sm underline" style={{ color: "var(--bp-accent)" }}>
          Open Incident Copilot in demo
        </Link>
      </div>
    </div>
  );
}
