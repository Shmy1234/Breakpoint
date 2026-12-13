import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionContext } from "@/server/auth";
import { getDb, schema } from "@/server/db";
import { folderBelongsToWorkspace } from "@/server/library/validate";

const patchItemSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  folderId: z.string().nullable().optional(),
  starred: z.boolean().optional()
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.isGuest) {
    return NextResponse.json({ error: "Guest workspace is read-only." }, { status: 403 });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }
  if (parsed.data.folderId !== undefined) {
    const validFolder = await folderBelongsToWorkspace(parsed.data.folderId, session.workspaceId);
    if (!validFolder) {
      return NextResponse.json({ error: "Destination folder not found in workspace" }, { status: 400 });
    }
  }
  const db = await getDb();
  await db
    .update(schema.items)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, session.workspaceId)));
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.isGuest) {
    return NextResponse.json({ error: "Guest workspace is read-only." }, { status: 403 });
  }
  const { id } = await context.params;
  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, session.workspaceId)));
  if (!existing[0]) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }
  await db
    .delete(schema.items)
    .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, session.workspaceId)));
  return NextResponse.json({ deleted: existing[0] });
}
