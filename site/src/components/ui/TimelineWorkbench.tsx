"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Pause, Play } from "lucide-react";
import type { BreakpointRun } from "@/server/runs/types";

export function TimelineWorkbench({ run }: { run: BreakpointRun }) {
  const [selectedFailureIdx, setSelectedFailureIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  const failure = run.failures[selectedFailureIdx] ?? run.failures[0] ?? null;
  const steps = failure?.reductionSteps ?? [];
  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx] ?? steps[0] ?? null;

  useEffect(() => {
    if (!playing || steps.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  async function copyCommand(command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold m-0">Incident timeline: {run.title}</h1>
        <p className="text-sm bp-muted mt-1 mb-0">
          Baseline trace spans and delta-debugging reduction replay (simulated, replay-verified).
        </p>
      </div>

      {failure && (
        <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold m-0">Fault reduction replay</h2>
              <p className="text-xs bp-muted m-0">
                Scrub or play through how delta debugging shrinks the failing workload while preserving the invariant violation.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {run.failures.map((item, idx) => (
                <button
                  key={item.invariant}
                  type="button"
                  onClick={() => {
                    setSelectedFailureIdx(idx);
                    setStepIdx(0);
                    setPlaying(false);
                  }}
                  aria-pressed={idx === selectedFailureIdx}
                  className="min-h-11 px-3 rounded-md border text-xs font-mono cursor-pointer"
                  style={{
                    backgroundColor:
                      idx === selectedFailureIdx ? "var(--bp-warn-soft)" : "var(--bp-bg)",
                    borderColor:
                      idx === selectedFailureIdx ? "var(--bp-accent)" : "var(--bp-divider)",
                    color:
                      idx === selectedFailureIdx ? "var(--bp-accent)" : "var(--bp-text)"
                  }}
                >
                  {item.invariant}
                </button>
              ))}
            </div>
          </div>

          <div
            className="p-4 rounded-md border bp-divider flex flex-col gap-3"
            style={{ backgroundColor: "var(--bp-bg)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx >= steps.length - 1) {
                      setStepIdx(0);
                    }
                    setPlaying((p) => !p);
                  }}
                  aria-label={playing ? "Pause reduction replay" : "Play reduction replay"}
                  className="inline-flex items-center gap-2 min-h-11 px-3 rounded-md border text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--bp-surface)",
                    borderColor: "var(--bp-divider)"
                  }}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? "Pause" : "Play"}</span>
                </button>
                <span className="text-xs font-mono">
                  Step {stepIdx + 1} / {steps.length} - {currentStep?.count ?? 0} order
                  {currentStep?.count === 1 ? "" : "s"} retained
                </span>
              </div>

              <span className="text-xs font-mono" style={{ color: "var(--bp-accent)" }}>
                {failure.trigger.Caller} &gt; {failure.trigger.Callee} ({failure.trigger.Kind})
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(0, steps.length - 1)}
              value={stepIdx}
              onChange={(e) => {
                setPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              aria-label="Reduction replay step"
              className="w-full"
            />

            <div className="flex flex-wrap gap-2">
              {(currentStep?.orders ?? []).map((orderId) => (
                <span
                  key={orderId}
                  className="text-xs font-mono px-2.5 py-1 rounded border"
                  style={{
                    backgroundColor: "var(--bp-surface)",
                    borderColor:
                      orderId === failure.minimalOrders[0]?.ID
                        ? "var(--bp-accent)"
                        : "var(--bp-divider)"
                  }}
                >
                  {orderId}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t bp-divider">
              <code className="text-xs font-mono bp-muted break-all">{failure.command}</code>
              <button
                type="button"
                onClick={() => copyCommand(failure.command)}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border cursor-pointer"
                style={{
                  backgroundColor: "var(--bp-surface)",
                  borderColor: "var(--bp-divider)"
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy replay"}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="bp-surface rounded-lg p-5 flex flex-col gap-4">
        <h2 className="text-lg font-semibold m-0">
          Baseline span chronology ({run.baselineSpans.length} spans)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b bp-divider text-xs bp-muted">
                <th className="py-2 pr-3">Trace</th>
                <th className="py-2 pr-3">Span</th>
                <th className="py-2 pr-3">Caller -&gt; Callee</th>
                <th className="py-2 pr-3">Operation</th>
                <th className="py-2 pr-3">Mutates</th>
                <th className="py-2 pr-3">Idempotent</th>
                <th className="py-2 pr-3">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y bp-divider font-mono text-xs">
              {run.baselineSpans.slice(0, 32).map((span) => (
                <tr key={span.spanId}>
                  <td className="py-2 pr-3 bp-muted">{span.traceId}</td>
                  <td className="py-2 pr-3 bp-muted">{span.spanId.slice(-6)}</td>
                  <td className="py-2 pr-3">
                    {span.caller} -&gt; {span.callee}
                  </td>
                  <td className="py-2 pr-3">{span.name}</td>
                  <td className="py-2 pr-3">{span.mutates ? "yes" : "no"}</td>
                  <td className="py-2 pr-3">{span.idempotent ? "yes" : "no"}</td>
                  <td className="py-2 pr-3">{(span.durationNano / 1_000_000).toFixed(1)} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
