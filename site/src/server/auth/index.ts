import crypto from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { getDb, getDbSync, schema } from "@/server/db";
import { loadAllRuns } from "@/server/runs/loader";

export const GUEST_EMAIL = "guest@breakpoint.local";
export const GUEST_USER_ID = "guest-user-breakpoint";
export const GUEST_WORKSPACE_ID = "guest-workspace-breakpoint";
export const GUEST_COOKIE_NAME = "breakpoint_guest_session";

function buildSocialProviders() {
  const providers: Record<string, { clientId: string; clientSecret: string }> = {};
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    providers.github = {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET
    };
  }
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    };
  }
  return providers;
}

export function getAuthProvidersAvailability() {
  return {
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || ""
  };
}

export const auth = betterAuth({
  database: drizzleAdapter(getDbSync(), {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification
    }
  }),
  secret: process.env.BETTER_AUTH_SECRET || "breakpoint-dev-secret-change-in-production-32",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8
  },
  socialProviders: buildSocialProviders(),
  plugins: [nextCookies()]
});

export async function ensureRunsSeeded(): Promise<number> {
  const db = await getDb();
  const runsList = loadAllRuns();
  for (const run of runsList) {
    await db
      .insert(schema.runs)
      .values({
        id: run.id,
        title: run.title,
        kind: run.kind,
        seed: run.seed,
        strategy: run.strategy,
        budget: run.budget,
        orderCount: run.orderCount,
        experimentsRun: run.experimentsRun,
        firstFailureIndex: run.firstFailureIndex,
        distinctFailures: run.distinctFailures,
        cliCommand: run.cliCommand,
        payload: run
      })
      .onConflictDoNothing();
  }
  return runsList.length;
}

let guestSeedInFlight: Promise<number> | null = null;

export async function seedGuestWorkspace(triggeredBy: string): Promise<number> {
  if (guestSeedInFlight) {
    return guestSeedInFlight;
  }
  guestSeedInFlight = runSeedGuestWorkspace(triggeredBy).finally(() => {
    guestSeedInFlight = null;
  });
  return guestSeedInFlight;
}

async function runSeedGuestWorkspace(triggeredBy: string): Promise<number> {
  const db = await getDb();
  await ensureRunsSeeded();

  await db
    .insert(schema.user)
    .values({
      id: GUEST_USER_ID,
      name: "Guest Engineer",
      email: GUEST_EMAIL,
      emailVerified: true,
      role: "guest",
      isGuest: true
    })
    .onConflictDoNothing();

  await db
    .insert(schema.workspaces)
    .values({
      id: GUEST_WORKSPACE_ID,
      ownerId: GUEST_USER_ID,
      name: "Guest demo workspace",
      isGuest: true
    })
    .onConflictDoNothing();

  const rootFolders = [
    { id: "guest-folder-getting-started", parentId: null, name: "Getting started" },
    { id: "guest-folder-campaigns", parentId: null, name: "Ranked campaigns" },
    { id: "guest-folder-baselines", parentId: "guest-folder-campaigns", name: "Strategy baselines" }
  ];

  const runsList = loadAllRuns();
  const seededItems = [
    {
      id: "guest-item-stock",
      folderId: "guest-folder-getting-started",
      runId: "ranked-seed-1234-b20",
      kind: "discovery",
      name: "Seed 1234 ranked fault discovery",
      summary: "3 distinct invariant failures in 20 experiments; first failure at experiment 1.",
      starred: true
    },
    {
      id: "guest-item-timeline",
      folderId: "guest-folder-getting-started",
      runId: "ranked-seed-1234-b20",
      kind: "timeline",
      name: "Stock negative reduction replay (8 to 1 orders)",
      summary: "Delta debugging reduced 8 orders to o3:gizmo:2 with orders>inventory:latency.",
      starred: true
    },
    {
      id: "guest-item-scenario-charge",
      folderId: "guest-folder-getting-started",
      runId: "ranked-seed-42-b20",
      kind: "scenario",
      name: "Double charge minimal reproduction",
      summary: "orders>payments:latency retry triggers duplicate charge in 1 order.",
      starred: false
    },
    {
      id: "guest-item-report-compare",
      folderId: "guest-folder-baselines",
      runId: "ranked-seed-1234-b20",
      kind: "report",
      name: "20-seed strategy comparison report",
      summary: "Ranked 20/20 (mean 1.00), random 19/20 (mean 2.21), exhaustive 20/20 (mean 3.00).",
      starred: false
    }
  ];

  for (const extra of runsList.slice(1, 5)) {
    seededItems.push({
      id: `guest-item-${extra.id}`,
      folderId: "guest-folder-campaigns",
      runId: extra.id,
      kind: "discovery",
      name: extra.title,
      summary: `${extra.distinctFailures} distinct failures across ${extra.experimentsRun} experiments (simulated).`,
      starred: false
    });
  }

  await db.transaction(async (tx) => {
    await tx.delete(schema.items).where(eq(schema.items.workspaceId, GUEST_WORKSPACE_ID));
    await tx.delete(schema.folders).where(eq(schema.folders.workspaceId, GUEST_WORKSPACE_ID));

    for (const folder of rootFolders) {
      await tx
        .insert(schema.folders)
        .values({
          id: folder.id,
          workspaceId: GUEST_WORKSPACE_ID,
          parentId: folder.parentId,
          name: folder.name
        })
        .onConflictDoNothing();
    }

    for (const item of seededItems) {
      await tx
        .insert(schema.items)
        .values({
          id: item.id,
          workspaceId: GUEST_WORKSPACE_ID,
          folderId: item.folderId,
          runId: item.runId,
          kind: item.kind,
          name: item.name,
          summary: item.summary,
          starred: item.starred
        })
        .onConflictDoNothing();
    }

    await tx.insert(schema.guestResets).values({
      id: crypto.randomUUID(),
      triggeredBy,
      itemsSeeded: seededItems.length
    });
  });

  return seededItems.length;
}

export async function ensureUserWorkspace(userId: string, userName: string): Promise<string> {
  const db = await getDb();
  await ensureRunsSeeded();

  const existing = await db
    .select()
    .from(schema.workspaces)
    .where(eq(schema.workspaces.ownerId, userId));

  if (existing.length > 0) {
    return existing[0].id;
  }

  const workspaceId = `ws-${userId}`;
  await db.insert(schema.workspaces).values({
    id: workspaceId,
    ownerId: userId,
    name: `${userName}'s workspace`,
    isGuest: false
  });

  const folderId = `folder-start-${userId}`;
  await db.insert(schema.folders).values({
    id: folderId,
    workspaceId,
    parentId: null,
    name: "Getting started"
  });

  const starterItems = [
    {
      runId: "ranked-seed-1234-b20",
      kind: "discovery",
      name: "Ranked campaign - seed 1234",
      summary: "3 distinct invariant failures in 20 experiments (simulated).",
      starred: true
    },
    {
      runId: "ranked-seed-42-b20",
      kind: "timeline",
      name: "Incident reduction replay - seed 42",
      summary: "Trace-derived chronology and delta-debugging steps (8 to 1 orders).",
      starred: false
    },
    {
      runId: "ranked-seed-99-b20",
      kind: "report",
      name: "Strategy baseline report",
      summary: "Compares ranked, random and exhaustive search over seeds 1 to 20.",
      starred: false
    }
  ];

  for (const starter of starterItems) {
    await db.insert(schema.items).values({
      id: crypto.randomUUID(),
      workspaceId,
      folderId,
      runId: starter.runId,
      kind: starter.kind,
      name: starter.name,
      summary: starter.summary,
      starred: starter.starred
    });
  }

  return workspaceId;
}

export interface SessionContext {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isGuest: boolean;
  };
  workspaceId: string;
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const db = await getDb();
  try {
    const reqHeaders = await headers();
    const result = await auth.api.getSession({ headers: reqHeaders });
    if (result?.user) {
      const workspaceId = await ensureUserWorkspace(result.user.id, result.user.name || "Engineer");
      const dbUser = await db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, result.user.id));
      const role = dbUser[0]?.role || "member";
      return {
        user: {
          id: result.user.id,
          name: result.user.name || "Engineer",
          email: result.user.email,
          role,
          isGuest: false
        },
        workspaceId
      };
    }
  } catch {
    return null;
  }

  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (guestToken) {
    const found = await db
      .select()
      .from(schema.session)
      .where(eq(schema.session.token, guestToken));
    if (found[0] && found[0].expiresAt > new Date()) {
      const ws = await db
        .select()
        .from(schema.workspaces)
        .where(eq(schema.workspaces.id, GUEST_WORKSPACE_ID));
      if (ws.length === 0) {
        await seedGuestWorkspace("auto-init");
      }
      return {
        user: {
          id: GUEST_USER_ID,
          name: "Guest Engineer",
          email: GUEST_EMAIL,
          role: "guest",
          isGuest: true
        },
        workspaceId: GUEST_WORKSPACE_ID
      };
    }
  }
  return null;
}

export async function createGuestSessionToken(): Promise<string> {
  const db = await getDb();
  const ws = await db
    .select()
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, GUEST_WORKSPACE_ID));
  if (ws.length === 0) {
    await seedGuestWorkspace("guest-sign-in");
  }
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(schema.session).values({
    id: crypto.randomUUID(),
    token,
    userId: GUEST_USER_ID,
    expiresAt
  });
  return token;
}
