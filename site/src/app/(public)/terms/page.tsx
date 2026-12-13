import React from "react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-5">
      <h1 className="text-3xl font-semibold m-0">Terms of use</h1>
      <p className="text-sm leading-relaxed bp-muted m-0">
        Breakpoint is provided as an engineering demonstration of dependency-aware fault discovery and
        delta debugging. All hosted runs are pre-computed from the open-source Go engine on a simulated
        checkout fixture with intentionally planted bugs.
      </p>
      <p className="text-sm leading-relaxed bp-muted m-0">
        Do not submit confidential production traces or secrets to the Incident Copilot. For custom
        workloads or live process fault injection, run the Go CLI locally.
      </p>
      <div className="pt-2">
        <Link href="/" className="text-sm underline" style={{ color: "var(--bp-accent)" }}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
