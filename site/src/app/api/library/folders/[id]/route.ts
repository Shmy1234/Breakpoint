import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionContext } from "@/server/auth";
import { getDb, schema } from "@/server/db";

const patchFolderSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  parentId: z.string().nullable().optional()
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
  const parsed = patchFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }
  const db = await getDb();
  await db
    .update(schema.folders)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(schema.folders.id, id), eq(schema.folders.workspaceId, session.workspaceId)));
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
  await db
    .delete(schema.folders)
    .where(and(eq(schema.folders.id, id), eq(schema.folders.workspaceId, session.workspaceId)));
  return NextResponse.json({ ok: true });
}
