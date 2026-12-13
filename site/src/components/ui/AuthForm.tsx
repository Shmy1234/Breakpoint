"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { StormFrontScenery } from "@/components/scenery/StormFrontScenery";
import { MotionButton } from "@/components/ui/MotionButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";
import { authClient } from "@/server/auth/client";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  providers: {
    github: boolean;
    google: boolean;
    turnstileSiteKey: string;
  };
}

export function AuthForm({ mode, providers }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleGuest() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next: "/app" })
      });
      if (!res.ok) {
        setError("Could not start guest demo session.");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while starting guest demo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "sign-up") {
        const res = await authClient.signUp.email(
          {
            name: name.trim() || "Engineer",
            email: email.trim(),
            password
          },
          turnstileToken
            ? { headers: { "x-turnstile-token": turnstileToken } }
            : undefined
        );
        if (res.error) {
          setError(res.error.message || "Unable to create account.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          return;
        }
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Authentication request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSocial(provider: "github" | "google") {
    setBusy(true);
    setError(null);
    try {
      await authClient.signIn.social({ provider, callbackURL: "/app" });
    } catch {
      setError(`Unable to sign in with ${provider}.`);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandMark size={28} />
          </Link>
          <ThemeToggle />
        </div>

        <main className="w-full max-w-md mx-auto py-10 flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold m-0">
              {mode === "sign-up" ? "Create your Breakpoint workspace" : "Sign in to Breakpoint"}
            </h1>
            <p className="text-sm bp-muted m-0">
              {mode === "sign-up"
                ? "New accounts start with 3 seeded simulated runs in a Getting started folder."
                : "Inspect fault-discovery campaigns, timelines, and minimized replays."}
            </p>
          </div>

          <MotionButton
            onClick={handleGuest}
            disabled={busy}
            variant="secondary"
            className="w-full"
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Try the demo as Guest
          </MotionButton>

          {(providers.github || providers.google) && (
            <div className="flex flex-col gap-2">
              {providers.github && (
                <MotionButton
                  onClick={() => handleSocial("github")}
                  disabled={busy}
                  variant="secondary"
                  className="w-full"
                >
                  Continue with GitHub
                </MotionButton>
              )}
              {providers.google && (
                <MotionButton
                  onClick={() => handleSocial("google")}
                  disabled={busy}
                  variant="secondary"
                  className="w-full"
                >
                  Continue with Google
                </MotionButton>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-xs bp-muted">
            <span className="flex-1 border-t bp-divider" />
            <span>or use email and password</span>
            <span className="flex-1 border-t bp-divider" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "sign-up" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-name" className="text-sm font-medium">
                  Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="min-h-11 px-3 rounded-md border text-sm"
                  style={{
                    backgroundColor: "var(--bp-surface)",
                    borderColor: "var(--bp-divider)",
                    color: "var(--bp-text)"
                  }}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-email" className="text-sm font-medium">
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="engineer@example.com"
                className="min-h-11 px-3 rounded-md border text-sm"
                style={{
                  backgroundColor: "var(--bp-surface)",
                  borderColor: "var(--bp-divider)",
                  color: "var(--bp-text)"
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-sm font-medium">
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="min-h-11 px-3 rounded-md border text-sm"
                style={{
                  backgroundColor: "var(--bp-surface)",
                  borderColor: "var(--bp-divider)",
                  color: "var(--bp-text)"
                }}
              />
            </div>

            {mode === "sign-up" && providers.turnstileSiteKey && (
              <TurnstileWidget
                siteKey={providers.turnstileSiteKey}
                onToken={setTurnstileToken}
              />
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md border text-sm"
                style={{
                  backgroundColor: "var(--bp-danger-soft)",
                  borderColor: "var(--bp-danger)"
                }}
              >
                {error}
              </div>
            )}

            <MotionButton type="submit" disabled={busy} className="w-full">
              {busy ? "Working..." : mode === "sign-up" ? "Create account" : "Sign in"}
            </MotionButton>
          </form>

          <p className="text-sm bp-muted m-0 text-center">
            {mode === "sign-up" ? (
              <>
                Already have an account?{" "}
                <Link href="/sign-in" className="underline" style={{ color: "var(--bp-accent)" }}>
                  Sign in
                </Link>
              </>
            ) : (
              <>
                Need a personal workspace?{" "}
                <Link href="/sign-up" className="underline" style={{ color: "var(--bp-accent)" }}>
                  Create an account
                </Link>
              </>
            )}
          </p>
        </main>

        <div className="text-xs bp-muted">
          Simulated checkout fixture evidence. <Link href="/ai" className="underline">AI disclosure</Link>
        </div>
      </div>

      <div
        className="hidden lg:flex relative border-l bp-divider flex-col justify-end p-10 overflow-hidden"
        style={{ backgroundColor: "var(--bp-surface)" }}
      >
        <StormFrontScenery staticMode className="absolute inset-0 w-full h-full" />
        <div className="relative z-10 max-w-md flex flex-col gap-3">
          <p className="text-sm font-medium m-0" style={{ color: "var(--bp-accent)" }}>
            Breakpoint
          </p>
          <p className="text-2xl font-semibold m-0" style={{ fontFamily: "var(--font-display)" }}>
            Make reliability failures small enough to explain.
          </p>
          <p className="text-sm bp-muted m-0">
            Every minimized scenario replays deterministically from its seed before entering the evidence bundle.
          </p>
        </div>
      </div>
    </div>
  );
}
