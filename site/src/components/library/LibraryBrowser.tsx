"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Folder,
  FolderPlus,
  Grid2x2,
  List,
  Pencil,
  Star,
  Trash2,
  Undo2
} from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";

export interface LibraryFolder {
  id: string;
  parentId: string | null;
  name: string;
}

export interface LibraryItem {
  id: string;
  folderId: string | null;
  runId: string | null;
  kind: string;
  name: string;
  summary: string;
  starred: boolean;
}

interface LibraryBrowserProps {
  initialFolders: LibraryFolder[];
  initialItems: LibraryItem[];
  currentFolderId: string | null;
  isGuest: boolean;
}

function itemUrl(item: LibraryItem): string {
  const runId = item.runId || "ranked-seed-1234-b20";
  if (item.kind === "timeline") {
    return `/app/timeline/${runId}`;
  }
  if (item.kind === "scenario") {
    return `/app/scenarios/${runId}`;
  }
  if (item.kind === "report") {
    return `/app/reports/${runId}`;
  }
  return `/app/discovery/${runId}`;
}

export function LibraryBrowser({
  initialFolders,
  initialItems,
  currentFolderId,
  isGuest
}: LibraryBrowserProps) {
  const router = useRouter();
  const [folders, setFolders] = useState<LibraryFolder[]>(initialFolders);
  const [items, setItems] = useState<LibraryItem[]>(initialItems);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterTab, setFilterTab] = useState<"folder" | "recent" | "starred">("folder");
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<LibraryItem | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);

  const breadcrumbs = useMemo(() => {
    const trail: LibraryFolder[] = [];
    let cursor = currentFolderId;
    let guard = 0;
    while (cursor && guard < 12) {
      const found = folders.find((f) => f.id === cursor);
      if (!found) {
        break;
      }
      trail.unshift(found);
      cursor = found.parentId;
      guard += 1;
    }
    return trail;
  }, [folders, currentFolderId]);

  const childFolders = useMemo(
    () =>
      filterTab === "folder"
        ? folders.filter((f) => (f.parentId ?? null) === (currentFolderId ?? null))
        : [],
    [folders, currentFolderId, filterTab]
  );

  const visibleItems = useMemo(() => {
    if (filterTab === "starred") {
      return items.filter((item) => item.starred);
    }
    if (filterTab === "recent") {
      return items.slice(0, 12);
    }
    return items.filter((item) => (item.folderId ?? null) === (currentFolderId ?? null));
  }, [items, currentFolderId, filterTab]);

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed || isGuest) {
      return;
    }
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "folder", name: trimmed, parentId: currentFolderId })
    });
    if (res.ok) {
      const data = await res.json();
      setFolders((prev) => [...prev, data.folder]);
      setNewFolderName("");
    }
  }

  async function toggleStar(item: LibraryItem) {
    if (isGuest) {
      return;
    }
    const nextStarred = !item.starred;
    setItems((prev) =>
      prev.map((entry) => (entry.id === item.id ? { ...entry, starred: nextStarred } : entry))
    );
    await fetch(`/api/library/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ starred: nextStarred })
    });
  }

  async function commitRename(itemId: string) {
    const trimmed = renameDraft.trim();
    setRenamingId(null);
    if (!trimmed || isGuest) {
      return;
    }
    setItems((prev) =>
      prev.map((entry) => (entry.id === itemId ? { ...entry, name: trimmed } : entry))
    );
    await fetch(`/api/library/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed })
    });
  }

  async function moveItemToFolder(itemId: string, targetFolderId: string | null) {
    if (isGuest) {
      return;
    }
    setItems((prev) =>
      prev.map((entry) => (entry.id === itemId ? { ...entry, folderId: targetFolderId } : entry))
    );
    await fetch(`/api/library/items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId: targetFolderId })
    });
  }

  async function deleteItem(item: LibraryItem) {
    if (isGuest) {
      return;
    }
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    setDeletedUndo(item);
    await fetch(`/api/library/items/${item.id}`, { method: "DELETE" });
  }

  async function undoDelete() {
    if (!deletedUndo || isGuest) {
      return;
    }
    const restore = deletedUndo;
    setDeletedUndo(null);
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "item",
        name: restore.name,
        kind: restore.kind,
        runId: restore.runId || "ranked-seed-1234-b20",
        summary: restore.summary,
        folderId: restore.folderId
      })
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => [data.item, ...prev]);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold m-0">Run library</h1>
          <nav aria-label="Folder breadcrumbs" className="flex flex-wrap items-center gap-1 text-xs bp-muted mt-1">
            <Link href="/app/library" className="hover:underline">
              Library
            </Link>
            {breadcrumbs.map((crumb) => (
              <React.Fragment key={crumb.id}>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link href={`/app/library/${crumb.id}`} className="hover:underline">
                  {crumb.name}
                </Link>
              </React.Fragment>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border bp-divider overflow-hidden">
            {(["folder", "recent", "starred"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterTab(tab)}
                className="min-h-11 px-3 text-xs font-medium capitalize cursor-pointer"
                style={{
                  backgroundColor:
                    filterTab === tab ? "var(--bp-surface-elevated)" : "var(--bp-surface)",
                  color: filterTab === tab ? "var(--bp-accent)" : "var(--bp-text)"
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            className="w-11 h-11 inline-flex items-center justify-center rounded-md border cursor-pointer"
            style={{
              backgroundColor:
                viewMode === "grid" ? "var(--bp-surface-elevated)" : "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <Grid2x2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            className="w-11 h-11 inline-flex items-center justify-center rounded-md border cursor-pointer"
            style={{
              backgroundColor:
                viewMode === "list" ? "var(--bp-surface-elevated)" : "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isGuest && filterTab === "folder" && (
        <form onSubmit={handleCreateFolder} className="flex flex-wrap items-center gap-2">
          <label htmlFor="new-folder-name" className="sr-only">
            New folder name
          </label>
          <input
            id="new-folder-name"
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="New folder name..."
            className="min-h-11 px-3 rounded-md border text-sm w-60"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)",
              color: "var(--bp-text)"
            }}
          />
          <MotionButton
            type="submit"
            variant="secondary"
            disabled={!newFolderName.trim()}
            icon={<FolderPlus className="w-4 h-4" />}
          >
            Create folder
          </MotionButton>
        </form>
      )}

      {deletedUndo && (
        <div
          role="status"
          className="p-3 rounded-md border flex items-center justify-between gap-3 text-sm"
          style={{
            backgroundColor: "var(--bp-surface)",
            borderColor: "var(--bp-accent)"
          }}
        >
          <span>Removed &ldquo;{deletedUndo.name}&rdquo; from library.</span>
          <button
            type="button"
            onClick={undoDelete}
            className="inline-flex items-center gap-1.5 font-medium underline cursor-pointer"
            style={{ color: "var(--bp-accent)" }}
          >
            <Undo2 className="w-4 h-4" />
            Undo
          </button>
        </div>
      )}

      {childFolders.length > 0 && (
        <section aria-label="Folders" className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold bp-muted m-0">Folders</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {childFolders.map((folder) => (
              <div
                key={folder.id}
                onDragOver={(e) => {
                  if (!isGuest) {
                    e.preventDefault();
                  }
                }}
                onDrop={() => {
                  if (dragItemId && !isGuest) {
                    moveItemToFolder(dragItemId, folder.id);
                    setDragItemId(null);
                  }
                }}
                className="bp-surface rounded-lg p-3.5 flex items-center justify-between gap-2"
              >
                <Link
                  href={`/app/library/${folder.id}`}
                  className="flex items-center gap-2.5 text-sm font-medium min-w-0 flex-1"
                >
                  <Folder className="w-4 h-4 shrink-0" style={{ color: "var(--bp-accent)" }} />
                  <span className="truncate">{folder.name}</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Saved items" className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold bp-muted m-0">
          {filterTab === "starred"
            ? "Starred items"
            : filterTab === "recent"
              ? "Recent items"
              : "Items"}
        </h2>

        {visibleItems.length === 0 ? (
          <div className="bp-surface rounded-lg p-6 text-sm bp-muted flex flex-col gap-2">
            <p className="m-0">No items in this view.</p>
            <div>
              <Link
                href="/app/discovery"
                className="underline font-medium"
                style={{ color: "var(--bp-accent)" }}
              >
                Browse seeded fault discovery runs
              </Link>
            </div>
          </div>
        ) : (
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                : "flex flex-col gap-2"
            }
          >
            {visibleItems.map((item) => (
              <article
                key={item.id}
                tabIndex={0}
                draggable={!isGuest}
                onDragStart={() => setDragItemId(item.id)}
                onClick={() => setSelectedId(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    router.push(itemUrl(item));
                  }
                }}
                className="bp-surface rounded-lg p-4 flex flex-col gap-3"
                style={{
                  borderColor: selectedId === item.id ? "var(--bp-accent)" : "var(--bp-divider)"
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {renamingId === item.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(item.id);
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => commitRename(item.id)}
                          aria-label="Rename item"
                          className="w-full px-2 py-1 text-sm rounded border"
                          style={{
                            backgroundColor: "var(--bp-bg)",
                            borderColor: "var(--bp-accent)",
                            color: "var(--bp-text)"
                          }}
                        />
                      </form>
                    ) : (
                      <Link
                        href={itemUrl(item)}
                        className="text-sm font-semibold hover:underline block truncate"
                      >
                        {item.name}
                      </Link>
                    )}
                    <span className="text-xs font-mono bp-muted">{item.kind}</span>
                  </div>

                  {!isGuest && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStar(item);
                        }}
                        aria-label={item.starred ? "Unstar item" : "Star item"}
                        className="w-9 h-9 inline-flex items-center justify-center rounded cursor-pointer"
                      >
                        <Star
                          className="w-4 h-4"
                          fill={item.starred ? "var(--bp-accent)" : "none"}
                          style={{ color: item.starred ? "var(--bp-accent)" : "var(--bp-text-secondary)" }}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingId(item.id);
                          setRenameDraft(item.name);
                        }}
                        aria-label="Rename item"
                        className="w-9 h-9 inline-flex items-center justify-center rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 bp-muted" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteItem(item);
                        }}
                        aria-label="Delete item"
                        className="w-9 h-9 inline-flex items-center justify-center rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 bp-muted" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs bp-muted m-0 leading-relaxed">{item.summary}</p>

                {!isGuest && folders.length > 0 && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t bp-divider">
                    <label htmlFor={`move-${item.id}`} className="text-xs bp-muted">
                      Folder
                    </label>
                    <select
                      id={`move-${item.id}`}
                      value={item.folderId ?? ""}
                      onChange={(e) => moveItemToFolder(item.id, e.target.value || null)}
                      className="text-xs px-2 py-1 rounded border"
                      style={{
                        backgroundColor: "var(--bp-bg)",
                        borderColor: "var(--bp-divider)",
                        color: "var(--bp-text)"
                      }}
                    >
                      <option value="">Root library</option>
                      {folders.map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {folder.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
