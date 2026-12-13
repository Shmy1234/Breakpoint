import React from "react";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="bp-surface rounded-lg p-6 max-w-md w-full flex flex-col gap-3">
        <h1 className="text-2xl font-semibold m-0">You are offline</h1>
        <p className="text-sm bp-muted m-0">
          Breakpoint could not reach the server. Reconnect to open your workspace, or run the Go engine
          locally with <code className="font-mono">go run ./cmd/breakpoint demo</code>.
        </p>
        <Link href="/" className="text-sm underline" style={{ color: "var(--bp-accent)" }}>
          Retry home
        </Link>
      </div>
    </main>
  );
}
