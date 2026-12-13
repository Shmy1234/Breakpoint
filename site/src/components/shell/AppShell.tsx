"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Command,
  FileBarChart2,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  Sparkles,
  X
} from "lucide-react";
import { AskPanel } from "@/components/ai/AskPanel";
import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { RunSummary } from "@/server/runs/types";

interface AppShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
    isGuest: boolean;
    role: string;
  };
  runs: RunSummary[];
  usageSummary: {
    remaining: number;
    limit: number;
  };
  turnstileSiteKey?: string;
}

const NAV_ITEMS = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/library", label: "Library", icon: FolderKanban },
  { href: "/app/discovery", label: "Fault discovery", icon: ShieldAlert },
  { href: "/app/timeline", label: "Incident timeline", icon: Activity },
  { href: "/app/scenarios", label: "Scenarios", icon: GitBranch },
  { href: "/app/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/app/ask", label: "Ask AI", icon: Sparkles },
  { href: "/app/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children, user, runs, usageSummary, turnstileSiteKey = "" }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [askDrawerOpen, setAskDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [duplicating, setDuplicating] = useState(false);

  const activeRunId = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const maybeId = segments[2];
    if (maybeId && runs.some((r) => r.id === maybeId)) {
      return maybeId;
    }
    return runs[0]?.id || "ranked-seed-1234-b20";
  }, [pathname, runs]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setAskDrawerOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setPaletteOpen(false);
        setAskDrawerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const paletteMatches = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const routeEntries = NAV_ITEMS.map((item) => ({
      label: item.label,
      meta: "Page",
      href: item.href
    }));
    const runEntries = runs.map((run) => ({
      label: run.title,
      meta: `${run.strategy} - seed ${run.seed}`,
      href: `/app/discovery/${run.id}`
    }));
    const all = [...routeEntries, ...runEntries];
    if (!q) {
      return all.slice(0, 10);
    }
    return all.filter(
      (entry) =>
        entry.label.toLowerCase().includes(q) || entry.meta.toLowerCase().includes(q)
    );
  }, [paletteQuery, runs]);

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleDuplicateGuest() {
    if (user.isGuest) {
      router.push("/sign-up?from=guest");
      return;
    }
    setDuplicating(true);
    try {
      await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "duplicate-guest" })
      });
      router.push("/app/library");
      router.refresh();
    } finally {
      setDuplicating(false);
    }
  }

  function isActive(href: string) {
    if (href === "/app") {
      return pathname === "/app";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md"
        style={{ backgroundColor: "var(--bp-accent)", color: "var(--bp-accent-fg)" }}
      >
        Skip to main content
      </a>

      <div className="flex flex-1 min-w-0">
        <aside
          aria-label="Application navigation"
          className={`hidden md:flex flex-col border-r shrink-0 transition-all duration-150 ${
            collapsed ? "w-18" : "w-60"
          }`}
          style={{
            backgroundColor: "var(--bp-surface)",
            borderColor: "var(--bp-divider)"
          }}
        >
          <div className="h-16 px-4 flex items-center justify-between border-b bp-divider">
            <Link href="/app" className="inline-flex items-center">
              <BrandMark size={26} showWordmark={!collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md cursor-pointer"
              style={{ color: "var(--bp-text-secondary)" }}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 p-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center gap-3 min-h-11 px-3 rounded-md text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--bp-surface-elevated)" : "transparent",
                    color: active ? "var(--bp-accent)" : "var(--bp-text)"
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t bp-divider flex flex-col gap-2">
            {!collapsed && (
              <div className="px-2 py-1.5 text-xs bp-muted flex flex-col gap-0.5">
                <span className="font-medium truncate" style={{ color: "var(--bp-text)" }}>
                  {user.name}
                </span>
                <span className="font-mono">
                  AI quota: {usageSummary.remaining}/{usageSummary.limit}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex items-center gap-2.5 min-h-11 px-3 rounded-md text-sm cursor-pointer"
              style={{ color: "var(--bp-text-secondary)" }}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header
            className="h-16 px-4 md:px-6 border-b flex items-center justify-between gap-3 shrink-0"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border cursor-pointer"
                style={{ borderColor: "var(--bp-divider)" }}
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 min-h-11 px-3 rounded-md border text-sm bp-muted cursor-pointer"
                style={{
                  backgroundColor: "var(--bp-bg)",
                  borderColor: "var(--bp-divider)"
                }}
              >
                <Command className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Jump to run or page</span>
                <span className="sm:hidden sr-only">Jump to run or page</span>
                <kbd aria-hidden="true" className="hidden sm:inline font-mono text-xs px-1.5 py-0.5 rounded border bp-divider">
                  Ctrl+K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAskDrawerOpen(true)}
                className="inline-flex items-center gap-2 min-h-11 px-3 rounded-md border text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--bp-bg)",
                  borderColor: "var(--bp-divider)",
                  color: "var(--bp-text)"
                }}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" style={{ color: "var(--bp-accent)" }} />
                <span>Ask AI</span>
                <kbd aria-hidden="true" className="hidden sm:inline font-mono text-xs bp-muted">Ctrl+J</kbd>
              </button>
              <ThemeToggle />
            </div>
          </header>

          {user.isGuest && (
            <div
              className="px-4 md:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{
                backgroundColor: "var(--bp-warn-soft)",
                borderColor: "var(--bp-divider)"
              }}
            >
              <span>
                Guest demo workspace (read-only, resets nightly). Runs are simulated from the Go engine.
              </span>
              <button
                type="button"
                onClick={handleDuplicateGuest}
                disabled={duplicating}
                className="underline font-semibold cursor-pointer"
                style={{ color: "var(--bp-accent)" }}
              >
                Duplicate to my workspace
              </button>
            </div>
          )}

          <main id="main-content" className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="w-72 max-w-[85vw] h-full p-4 flex flex-col gap-3 border-r"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <div className="flex items-center justify-between">
              <BrandMark size={26} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 inline-flex items-center justify-center rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 flex-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 min-h-11 px-3 rounded-md text-sm font-medium"
                    style={{
                      backgroundColor: active ? "var(--bp-surface-elevated)" : "transparent",
                      color: active ? "var(--bp-accent)" : "var(--bp-text)"
                    }}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 min-h-11 px-3 text-sm bp-muted"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
          <button
            type="button"
            aria-label="Dismiss navigation menu"
            className="flex-1 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {askDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close Ask panel backdrop"
            className="flex-1 bg-black/45"
            onClick={() => setAskDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Ask Incident Copilot"
            className="w-full max-w-md h-full overflow-y-auto p-5 border-l flex flex-col gap-4"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <div className="flex items-center justify-between border-b pb-3 bp-divider">
              <span className="text-base font-semibold">Ask Breakpoint Copilot</span>
              <button
                type="button"
                onClick={() => setAskDrawerOpen(false)}
                aria-label="Close Ask panel"
                className="w-11 h-11 inline-flex items-center justify-center rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <AskPanel
              runs={runs}
              defaultRunId={activeRunId}
              compact
              isGuest={user.isGuest}
              turnstileSiteKey={turnstileSiteKey}
            />
          </div>
        </div>
      )}

      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/55">
          <div
            role="dialog"
            aria-label="Command palette"
            className="w-full max-w-lg rounded-lg border overflow-hidden"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <div className="p-3 border-b bp-divider flex items-center gap-2">
              <Command className="w-4 h-4 bp-muted" />
              <input
                type="search"
                autoFocus
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Search pages or seeded runs..."
                className="flex-1 bg-transparent text-sm outline-none"
                style={{ color: "var(--bp-text)" }}
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close command palette"
                className="w-9 h-9 inline-flex items-center justify-center rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="m-0 p-2 list-none max-h-80 overflow-y-auto flex flex-col gap-1">
              {paletteMatches.map((entry) => (
                <li key={`${entry.href}-${entry.label}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      setPaletteQuery("");
                      router.push(entry.href);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-md flex items-center justify-between text-sm cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: "var(--bp-bg)" }}
                  >
                    <span>{entry.label}</span>
                    <span className="text-xs font-mono bp-muted">{entry.meta}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
