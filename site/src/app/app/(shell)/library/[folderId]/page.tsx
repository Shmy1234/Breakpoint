import React from "react";
import { desc, eq } from "drizzle-orm";
import { LibraryBrowser } from "@/components/library/LibraryBrowser";
import { getSessionContext } from "@/server/auth";
import { getDb, schema } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function LibraryFolderPage({
  params
}: {
  params: Promise<{ folderId: string }>;
}) {
  const { folderId } = await params;
  const session = await getSessionContext();
  const db = await getDb();
  const workspaceId = session?.workspaceId || "";
  const [foldersList, itemsList] = workspaceId
    ? await Promise.all([
        db.select().from(schema.folders).where(eq(schema.folders.workspaceId, workspaceId)),
        db
          .select()
          .from(schema.items)
          .where(eq(schema.items.workspaceId, workspaceId))
          .orderBy(desc(schema.items.lastOpenedAt))
      ])
    : [[], []];

  return (
    <LibraryBrowser
      initialFolders={foldersList}
      initialItems={itemsList}
      currentFolderId={folderId}
      isGuest={session?.user.isGuest ?? true}
    />
  );
}
