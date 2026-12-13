"use client";

import React, { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";

export interface UseCaseSlide {
  id: string;
  title: string;
  edge: string;
  faultKind: string;
  outcome: string;
  metric: string;
  command: string;
  demoHref: string;
  steps: string[];
}

export function UseCaseCarousel({ slides }: { slides: UseCaseSlide[] }) {
  const [index, setIndex] = useState(0);
  const current = slides[index] ?? slides[0];

  if (!current) {
    return null;
  }

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label="Real simulated scenarios"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold m-0">Seeded Go engine scenarios</h2>
          <p className="text-sm bp-muted mt-1 mb-0">
            Every figure below is computed by the bundled Go engine on the simulated checkout fixture.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous scenario"
            className="w-11 h-11 inline-flex items-center justify-center rounded-md border cursor-pointer"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono bp-muted px-2">
            {index + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={next}
            aria-label="Next scenario"
            className="w-11 h-11 inline-flex items-center justify-center rounded-md border cursor-pointer"
            style={{
              backgroundColor: "var(--bp-surface)",
              borderColor: "var(--bp-divider)"
            }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="bp-surface rounded-lg p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        data-testid="use-case-slide"
      >
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span
              className="px-2.5 py-1 rounded border"
              style={{
                backgroundColor: "var(--bp-surface-elevated)",
                borderColor: "var(--bp-divider)"
              }}
            >
              {current.edge}
            </span>
            <span
              className="px-2.5 py-1 rounded border"
              style={{
                backgroundColor: "var(--bp-warn-soft)",
                borderColor: "var(--bp-warn)",
                color: "var(--bp-warn)"
              }}
            >
              {current.faultKind}
            </span>
          </div>

          <h3 className="text-xl font-semibold m-0">{current.title}</h3>
          <p className="text-sm leading-relaxed m-0 bp-muted">{current.outcome}</p>

          <div className="text-sm font-mono font-medium" style={{ color: "var(--bp-accent)" }}>
            {current.metric}
          </div>

          <div className="pt-1">
            <MotionButton
              href={current.demoHref}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Open in demo
            </MotionButton>
          </div>
        </div>

        <div
          className="lg:col-span-6 rounded-md border p-4 flex flex-col gap-3"
          style={{
            backgroundColor: "var(--bp-bg)",
            borderColor: "var(--bp-divider)"
          }}
        >
          <div className="flex items-center justify-between text-xs font-mono bp-muted">
            <span>Simulated trace & reduction snapshot</span>
            <span>Replay-verified</span>
          </div>
          <svg
            viewBox="0 0 460 150"
            className="w-full h-auto"
            role="img"
            aria-label={`Dependency path for ${current.title}`}
          >
            <line x1="70" y1="75" x2="185" y2="75" stroke="var(--bp-divider)" strokeWidth="2" />
            <line
              x1="215"
              y1="75"
              x2="345"
              y2="75"
              stroke="var(--bp-accent)"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
            <rect
              x="16"
              y="52"
              width="86"
              height="46"
              rx="6"
              fill="var(--bp-surface)"
              stroke="var(--bp-divider)"
            />
            <text x="59" y="80" textAnchor="middle" fill="var(--bp-text)" fontSize="13">
              client
            </text>
            <rect
              x="154"
              y="52"
              width="96"
              height="46"
              rx="6"
              fill="var(--bp-surface)"
              stroke="var(--bp-accent)"
              strokeWidth="2"
            />
            <text x="202" y="80" textAnchor="middle" fill="var(--bp-text)" fontSize="13">
              orders
            </text>
            <rect
              x="332"
              y="52"
              width="112"
              height="46"
              rx="6"
              fill="var(--bp-surface)"
              stroke="var(--bp-danger)"
              strokeWidth="2"
            />
            <text x="388" y="80" textAnchor="middle" fill="var(--bp-text)" fontSize="13">
              {current.edge.split(">")[1]?.trim() || "target"}
            </text>
            <text
              x="290"
              y="44"
              textAnchor="middle"
              fill="var(--bp-accent)"
              fontSize="11"
              fontFamily="monospace"
            >
              {current.faultKind}
            </text>
          </svg>
          <div className="flex flex-wrap gap-2">
            {current.steps.map((step) => (
              <span
                key={step}
                className="text-xs font-mono px-2 py-1 rounded border"
                style={{
                  backgroundColor: "var(--bp-surface)",
                  borderColor: "var(--bp-divider)"
                }}
              >
                {step}
              </span>
            ))}
          </div>
          <code className="text-xs font-mono bp-muted break-all">{current.command}</code>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-4">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setIndex(idx)}
            aria-label={`Select scenario ${idx + 1}: ${slide.title}`}
            aria-pressed={idx === index}
            className="min-w-7 h-7 flex items-center justify-center cursor-pointer"
          >
            <span
              className="block h-2 rounded-full transition-all"
              style={{
                width: idx === index ? "24px" : "8px",
                backgroundColor: idx === index ? "var(--bp-accent)" : "var(--bp-divider)"
              }}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
