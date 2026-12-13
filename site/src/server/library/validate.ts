import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

export async function folderBelongsToWorkspace(
  folderId: string | null | undefined,
  workspaceId: string
): Promise<boolean> {
  if (!folderId) {
    return true;
  }
  const db = await getDb();
  const rows = await db
    .select({ id: schema.folders.id })
    .from(schema.folders)
    .where(and(eq(schema.folders.id, folderId), eq(schema.folders.workspaceId, workspaceId)));
  return rows.length > 0;
}

export async function wouldCreateFolderCycle(
  folderId: string,
  targetParentId: string | null | undefined,
  workspaceId: string
): Promise<boolean> {
  if (!targetParentId) {
    return false;
  }
  if (folderId === targetParentId) {
    return true;
  }
  const db = await getDb();
  const allFolders = await db
    .select({ id: schema.folders.id, parentId: schema.folders.parentId })
    .from(schema.folders)
    .where(eq(schema.folders.workspaceId, workspaceId));

  const parentMap = new Map(allFolders.map((f) => [f.id, f.parentId]));
  let cursor: string | null | undefined = targetParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === folderId) {
      return true;
    }
    if (visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor);
  }
  return false;
}
