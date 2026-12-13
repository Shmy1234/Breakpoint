import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export type AppDb = ReturnType<typeof drizzlePglite<typeof schema>>;

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "user" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "email" text NOT NULL UNIQUE,
    "email_verified" boolean DEFAULT false NOT NULL,
    "image" text,
    "role" text DEFAULT 'member' NOT NULL,
    "is_guest" boolean DEFAULT false NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "session" (
    "id" text PRIMARY KEY NOT NULL,
    "expires_at" timestamp NOT NULL,
    "token" text NOT NULL UNIQUE,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    "ip_address" text,
    "user_agent" text,
    "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "account" (
    "id" text PRIMARY KEY NOT NULL,
    "account_id" text NOT NULL,
    "provider_id" text NOT NULL,
    "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    "access_token" text,
    "refresh_token" text,
    "id_token" text,
    "access_token_expires_at" timestamp,
    "refresh_token_expires_at" timestamp,
    "scope" text,
    "password" text,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "verification" (
    "id" text PRIMARY KEY NOT NULL,
    "identifier" text NOT NULL,
    "value" text NOT NULL,
    "expires_at" timestamp NOT NULL,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS "workspaces" (
    "id" text PRIMARY KEY NOT NULL,
    "owner_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "is_guest" boolean DEFAULT false NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "folders" (
    "id" text PRIMARY KEY NOT NULL,
    "workspace_id" text NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
    "parent_id" text,
    "name" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "runs" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "kind" text DEFAULT 'simulated' NOT NULL,
    "seed" integer NOT NULL,
    "strategy" text NOT NULL,
    "budget" integer NOT NULL,
    "order_count" integer NOT NULL,
    "experiments_run" integer NOT NULL,
    "first_failure_index" integer,
    "distinct_failures" integer NOT NULL,
    "cli_command" text NOT NULL,
    "payload" jsonb NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "items" (
    "id" text PRIMARY KEY NOT NULL,
    "workspace_id" text NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
    "folder_id" text REFERENCES "folders"("id") ON DELETE SET NULL,
    "run_id" text REFERENCES "runs"("id") ON DELETE SET NULL,
    "kind" text NOT NULL,
    "name" text NOT NULL,
    "summary" text DEFAULT '' NOT NULL,
    "starred" boolean DEFAULT false NOT NULL,
    "last_opened_at" timestamp DEFAULT now() NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "ai_usage" (
    "id" text PRIMARY KEY NOT NULL,
    "subject_key" text NOT NULL,
    "day_key" text NOT NULL,
    "count" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ai_usage_subject_day_idx" ON "ai_usage" ("subject_key", "day_key")`,
  `CREATE TABLE IF NOT EXISTS "rate_limits" (
    "id" text PRIMARY KEY NOT NULL,
    "bucket_key" text NOT NULL,
    "window_key" text NOT NULL,
    "count" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "rate_limits_bucket_window_idx" ON "rate_limits" ("bucket_key", "window_key")`,
  `CREATE TABLE IF NOT EXISTS "guest_resets" (
    "id" text PRIMARY KEY NOT NULL,
    "triggered_by" text NOT NULL,
    "items_seeded" integer NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`
];

const globalForDb = globalThis as unknown as {
  breakpointDb?: AppDb;
  breakpointPglite?: PGlite;
  breakpointReady?: Promise<void>;
};

function createConnection(): { db: AppDb; ready: Promise<void> } {
  const url = process.env.DATABASE_URL || "pglite://./.local-pg";
  if (url.startsWith("pglite://")) {
    const rawPath = url.replace("pglite://", "");
    const resolved = rawPath === ":memory:" ? undefined : path.resolve(process.cwd(), rawPath);
    if (resolved) {
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
    const client = globalForDb.breakpointPglite ?? new PGlite(resolved);
    globalForDb.breakpointPglite = client;
    const db = drizzlePglite(client, { schema });
    const ready = (async () => {
      for (const stmt of INIT_STATEMENTS) {
        await client.exec(stmt);
      }
    })();
    return { db, ready };
  }
  if (url.includes("neon.tech")) {
    const sql = neon(url);
    const db = drizzleNeon(sql, { schema }) as unknown as AppDb;
    return { db, ready: Promise.resolve() };
  }
  const pgClient = postgres(url, { prepare: false });
  const db = drizzlePostgres(pgClient, { schema }) as unknown as AppDb;
  const ready = (async () => {
    for (const stmt of INIT_STATEMENTS) {
      await pgClient.unsafe(stmt);
    }
  })();
  return { db, ready };
}

export function getDbSync(): AppDb {
  if (!globalForDb.breakpointDb) {
    const conn = createConnection();
    globalForDb.breakpointDb = conn.db;
    globalForDb.breakpointReady = conn.ready;
  }
  return globalForDb.breakpointDb;
}

export async function getDb(): Promise<AppDb> {
  const db = getDbSync();
  if (globalForDb.breakpointReady) {
    await globalForDb.breakpointReady;
  }
  return db;
}

export { schema };
