import React from "react";
import { desc } from "drizzle-orm";
import { getDailyUsage, getGuestDailyLimit, USER_DAILY_AI_LIMIT } from "@/server/ai/copilot";
import { getSessionContext } from "@/server/auth";
import { getDb, schema } from "@/server/db";
import { ThemeSelector } from "@/components/ui/ThemeSelector";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getSessionContext();
  const isGuest = session?.user.isGuest ?? true;
  const subjectKey = isGuest ? "guest-shared" : `user:${session?.user.id}`;
  const limit = isGuest ? getGuestDailyLimit() : USER_DAILY_AI_LIMIT;
  const usage = await getDailyUsage(subjectKey, limit);
  const db = await getDb();
  const resets = await db
    .select()
    .from(schema.guestResets)
    .orderBy(desc(schema.guestResets.createdAt))
    .limit(5);

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold m-0">Settings</h1>
        <p className="text-sm bp-muted mt-1 mb-0">
          Account profile, appearance preference, and daily Incident Copilot usage.
        </p>
      </div>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <h2 className="text-lg font-semibold m-0">Profile</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm m-0">
          <div>
            <dt className="text-xs bp-muted">Name</dt>
            <dd className="m-0 font-medium">{session?.user.name}</dd>
          </div>
          <div>
            <dt className="text-xs bp-muted">Email</dt>
            <dd className="m-0 font-mono">{session?.user.email}</dd>
          </div>
          <div>
            <dt className="text-xs bp-muted">Workspace mode</dt>
            <dd className="m-0">{isGuest ? "Shared guest demo (read-only)" : "Personal workspace"}</dd>
          </div>
          <div>
            <dt className="text-xs bp-muted">Copilot usage today</dt>
            <dd className="m-0 font-mono">
              {usage.used} used / {usage.limit} limit ({usage.remaining} remaining)
            </dd>
          </div>
        </dl>
      </section>

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
        <h2 className="text-lg font-semibold m-0">Appearance</h2>
        <ThemeSelector />
      </section>

      {session?.user.role === "admin" && (
        <section className="bp-surface rounded-lg p-5 flex flex-col gap-3">
          <h2 className="text-lg font-semibold m-0">Admin guest reset log</h2>
          <ul className="m-0 p-0 list-none divide-y bp-divider text-xs font-mono">
            {resets.map((row) => (
              <li key={row.id} className="py-2 flex items-center justify-between">
                <span>{row.triggeredBy}</span>
                <span>{row.itemsSeeded} items</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
