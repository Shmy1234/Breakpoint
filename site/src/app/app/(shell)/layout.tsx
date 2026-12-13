import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { getDailyUsage, getGuestDailyLimit, USER_DAILY_AI_LIMIT } from "@/server/ai/copilot";
import { getSessionContext } from "@/server/auth";
import { listRunSummaries } from "@/server/runs/loader";

export const dynamic = "force-dynamic";

export default async function SignedInShellLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionContext();
  if (!session) {
    redirect("/sign-in");
  }
  const runs = listRunSummaries();
  const subjectKey = session.user.isGuest ? "guest-shared" : `user:${session.user.id}`;
  const limit = session.user.isGuest ? getGuestDailyLimit() : USER_DAILY_AI_LIMIT;
  const usage = await getDailyUsage(subjectKey, limit);

  return (
    <AppShell
      user={session.user}
      runs={runs}
      usageSummary={{ remaining: usage.remaining, limit: usage.limit }}
      turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || ""}
    >
      {children}
    </AppShell>
  );
}
