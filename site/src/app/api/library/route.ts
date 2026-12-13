import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionContext, GUEST_WORKSPACE_ID } from "@/server/auth";
import { getDb, schema } from "@/server/db";
import { folderBelongsToWorkspace } from "@/server/library/validate";

const createFolderSchema = z.object({
  type: z.literal("folder"),
  name: z.string().trim().min(1).max(80),
  parentId: z.string().nullable().optional()
});

const createItemSchema = z.object({
  type: z.literal("item"),
  name: z.string().trim().min(1).max(120),
  kind: z.enum(["discovery", "timeline", "scenario", "report"]),
  runId: z.string().min(1),
  summary: z.string().max(240).optional(),
  folderId: z.string().nullable().optional()
});

const duplicateGuestSchema = z.object({
  type: z.literal("duplicate-guest")
});

const postSchema = z.union([createFolderSchema, createItemSchema, duplicateGuestSchema]);

export async function GET() {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await getDb();
  const [foldersList, itemsList] = await Promise.all([
    db.select().from(schema.folders).where(eq(schema.folders.workspaceId, session.workspaceId)),
    db
      .select()
      .from(schema.items)
      .where(eq(schema.items.workspaceId, session.workspaceId))
      .orderBy(desc(schema.items.lastOpenedAt))
  ]);
  return NextResponse.json({
    workspaceId: session.workspaceId,
    isGuest: session.user.isGuest,
    folders: foldersList,
    items: itemsList
  });
}

export async function POST(request: NextRequest) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.isGuest) {
    return NextResponse.json(
      { error: "Guest workspace is read-only. Create an account to save changes." },
      { status: 403 }
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
  const db = await getDb();

  if (parsed.data.type === "folder") {
    const validParent = await folderBelongsToWorkspace(parsed.data.parentId, session.workspaceId);
    if (!validParent) {
      return NextResponse.json({ error: "Parent folder not found in workspace" }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const record = {
      id,
      workspaceId: session.workspaceId,
      parentId: parsed.data.parentId ?? null,
      name: parsed.data.name
    };
    await db.insert(schema.folders).values(record);
    return NextResponse.json({ folder: record }, { status: 201 });
  }

  if (parsed.data.type === "item") {
    const validFolder = await folderBelongsToWorkspace(parsed.data.folderId, session.workspaceId);
    if (!validFolder) {
      return NextResponse.json({ error: "Destination folder not found in workspace" }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const record = {
      id,
      workspaceId: session.workspaceId,
      folderId: parsed.data.folderId ?? null,
      runId: parsed.data.runId,
      kind: parsed.data.kind,
      name: parsed.data.name,
      summary: parsed.data.summary || "",
      starred: false
    };
    await db.insert(schema.items).values(record);
    return NextResponse.json({ item: record }, { status: 201 });
  }

  const guestItems = await db
    .select()
    .from(schema.items)
    .where(eq(schema.items.workspaceId, GUEST_WORKSPACE_ID));

  const targetFolderId = crypto.randomUUID();
  await db.insert(schema.folders).values({
    id: targetFolderId,
    workspaceId: session.workspaceId,
    parentId: null,
    name: "Imported from guest demo"
  });

  for (const item of guestItems) {
    await db.insert(schema.items).values({
      id: crypto.randomUUID(),
      workspaceId: session.workspaceId,
      folderId: targetFolderId,
      runId: item.runId,
      kind: item.kind,
      name: item.name,
      summary: item.summary,
      starred: item.starred
    });
  }

  return NextResponse.json({ duplicated: guestItems.length, folderId: targetFolderId }, { status: 201 });
}
