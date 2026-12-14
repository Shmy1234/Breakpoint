import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { MotionButton } from "@/components/ui/MotionButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#public-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md"
        style={{ backgroundColor: "var(--bp-accent)", color: "var(--bp-accent-fg)" }}
      >
        Skip to content
      </a>

      <header
        className="sticky top-0 z-30 h-16 border-b"
        style={{
          backgroundColor: "var(--bp-bg)",
          borderColor: "var(--bp-divider)"
        }}
      >
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Breakpoint" className="inline-flex items-center max-sm:[\&_span_span]:hidden">
            <BrandMark size={28} />
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/sign-in"
              className="inline-flex items-center min-h-11 sm:px-3 whitespace-nowrap text-sm font-medium rounded-md hover:underline"
            >
              Sign in
            </Link>
            <MotionButton
              href="/api/auth/guest?next=/app"
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Try the demo
            </MotionButton>
          </nav>
        </div>
      </header>

      <main id="public-main" className="flex-1">
        {children}
      </main>

      <footer className="border-t bp-divider mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm bp-muted">
          <div className="flex items-center gap-3">
            <BrandMark size={22} />
            <span>Simulated fault-discovery evidence from the Breakpoint Go engine.</span>
          </div>
          <nav aria-label="Footer" className="flex items-center gap-5">
            <Link href="/ai" className="hover:underline">
              AI disclosure
            </Link>
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
