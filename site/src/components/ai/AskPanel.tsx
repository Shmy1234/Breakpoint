"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Send, Sparkles } from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";
import type { RunSummary } from "@/server/runs/types";

interface CitationItem {
  label: string;
  href: string;
  detail: string;
}

interface CopilotAnswer {
  answer: string;
  citations: CitationItem[];
  suggestedNextFault: {
    edge: string;
    kind: string;
    rationale: string;
  } | null;
  mode: "openai" | "stub";
  remainingToday: number;
  limitToday: number;
}

interface AskPanelProps {
  runs: RunSummary[];
  defaultRunId?: string;
  compact?: boolean;
  isGuest?: boolean;
  turnstileSiteKey?: string;
}

const SUGGESTED_PROMPTS = [
  "Summarize the incident chronology and which invariant broke first.",
  "Which fault should we inject next on this checkout dependency graph?",
  "Compare ranked search against random and exhaustive baselines."
];

export function AskPanel({
  runs,
  defaultRunId = "ranked-seed-1234-b20",
  compact = false,
  isGuest = false,
  turnstileSiteKey = ""
}: AskPanelProps) {
  const [chosenRunId, setChosenRunId] = useState<string | null>(null);
  const selectedRunId = chosenRunId ?? defaultRunId;
  const [question, setQuestion] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CopilotAnswer | null>(null);
  const [quota, setQuota] = useState<{ remaining: number; limit: number; mode: string } | null>(null);

  useEffect(() => {
    fetch("/api/ai/ask")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.remaining === "number") {
          setQuota({ remaining: data.remaining, limit: data.limit, mode: data.mode });
        }
      })
      .catch(() => {});
  }, []);

  async function submitQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          runId: selectedRunId,
          turnstileToken: turnstileToken || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete request.");
        if (typeof data.remainingToday === "number") {
          setQuota((prev) => ({
            remaining: data.remainingToday,
            limit: data.limitToday ?? prev?.limit ?? 20,
            mode: prev?.mode ?? "stub"
          }));
        }
        return;
      }
      setResult(data as CopilotAnswer);
      setQuota({
        remaining: data.remainingToday,
        limit: data.limitToday,
        mode: data.mode
      });
    } catch {
      setError("Network error while contacting the incident copilot.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: "var(--bp-accent)" }} />
          <span className="text-sm font-medium">Incident Copilot</span>
        </div>
        {quota && (
          <span className="text-xs font-mono bp-muted" data-testid="ai-quota-meter">
            {quota.remaining}/{quota.limit} left today
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={compact ? "ask-panel-run" : "ask-page-run"} className="text-xs bp-muted">
          Run evidence bundle (simulated)
        </label>
        <select
          id={compact ? "ask-panel-run" : "ask-page-run"}
          value={selectedRunId}
          onChange={(e) => setChosenRunId(e.target.value)}
          className="min-h-11 px-3 rounded-md border text-sm"
          style={{
            backgroundColor: "var(--bp-bg)",
            borderColor: "var(--bp-divider)",
            color: "var(--bp-text)"
          }}
        >
          {runs.map((run) => (
            <option key={run.id} value={run.id}>
              {run.title} ({run.distinctFailures} failures / {run.experimentsRun} exps)
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              setQuestion(prompt);
              submitQuestion(prompt);
            }}
            className="text-left text-xs px-3 py-2 rounded-md border cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bp-surface-elevated)",
              borderColor: "var(--bp-divider)",
              color: "var(--bp-text)"
            }}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor={compact ? "ask-panel-input" : "ask-page-input"} className="sr-only">
          Ask about this incident chronology
        </label>
        <textarea
          id={compact ? "ask-panel-input" : "ask-page-input"}
          rows={compact ? 3 : 4}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask for a chronology summary, invariant breakdown, or next fault to try..."
          className="w-full p-3 rounded-md border text-sm resize-y"
          style={{
            backgroundColor: "var(--bp-bg)",
            borderColor: "var(--bp-divider)",
            color: "var(--bp-text)"
          }}
        />
        {isGuest && turnstileSiteKey && (
          <TurnstileWidget siteKey={turnstileSiteKey} onToken={setTurnstileToken} />
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs bp-muted">Cites real simulated Go engine runs only.</span>
          <MotionButton
            type="submit"
            disabled={loading || question.trim().length < 2}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            {loading ? "Analyzing..." : "Ask copilot"}
          </MotionButton>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-md border text-sm flex flex-col gap-2"
          style={{
            backgroundColor: "var(--bp-danger-soft)",
            borderColor: "var(--bp-danger)",
            color: "var(--bp-text)"
          }}
        >
          <p className="m-0">{error}</p>
          <div className="flex flex-wrap gap-3 text-xs font-medium">
            <Link href={`/app/timeline/${selectedRunId}`} className="underline">
              Open incident timeline
            </Link>
            <Link href={`/app/scenarios/${selectedRunId}`} className="underline">
              Inspect minimized scenarios
            </Link>
          </div>
        </div>
      )}

      {result && (
        <div
          className="p-4 rounded-md border flex flex-col gap-4"
          style={{
            backgroundColor: "var(--bp-bg)",
            borderColor: "var(--bp-divider)"
          }}
          data-testid="copilot-answer"
        >
          <div className="text-sm leading-relaxed whitespace-pre-line">{result.answer}</div>

          {result.suggestedNextFault && (
            <div
              className="p-3 rounded-md border text-xs flex flex-col gap-1"
              style={{
                backgroundColor: "var(--bp-warn-soft)",
                borderColor: "var(--bp-warn)"
              }}
            >
              <div className="font-semibold">
                Suggested next fault: {result.suggestedNextFault.edge} ({result.suggestedNextFault.kind})
              </div>
              <div className="bp-muted">{result.suggestedNextFault.rationale}</div>
            </div>
          )}

          {result.citations.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="text-xs font-semibold bp-muted">Cited evidence</div>
              <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
                {result.citations.map((cite) => (
                  <li key={`${cite.href}-${cite.label}`}>
                    <Link
                      href={cite.href}
                      className="inline-flex items-center gap-1.5 text-xs font-mono underline"
                      style={{ color: "var(--bp-accent)" }}
                    >
                      <span>{cite.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
