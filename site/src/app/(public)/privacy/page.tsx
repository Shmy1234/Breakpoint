import React from "react";
import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-5">
      <h1 className="text-3xl font-semibold m-0">Privacy</h1>
      <p className="text-sm leading-relaxed bp-muted m-0">
        Breakpoint stores only the account details you provide at sign-up (name, email, and hashed password
        or OAuth identifier), your workspace folders and saved run references, and daily copilot request counts.
      </p>
      <p className="text-sm leading-relaxed bp-muted m-0">
        No third-party analytics scripts or ad trackers are loaded. The shared guest demo workspace resets
        nightly. All reliability runs shown on this site are simulated on the bundled checkout fixture.
      </p>
      <div className="pt-2">
        <Link href="/" className="text-sm underline" style={{ color: "var(--bp-accent)" }}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
