import React from "react";

interface BrandMarkProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function BrandMark({ size = 28, showWordmark = true, className = "" }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="12"
          fill="var(--bp-surface)"
          stroke="var(--bp-divider)"
          strokeWidth="3"
        />
        <path
          d="M15 27L31 14L27 28L43 18L35 38L49 30L30 50L34 34L19 42L24 27H15Z"
          fill="var(--bp-accent)"
        />
        <path
          d="M13 17L19 11M47 49L53 43M13 51L19 45"
          stroke="var(--bp-text-secondary)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span
          className="font-semibold tracking-tight text-lg"
          style={{ fontFamily: "var(--font-display)", color: "var(--bp-text)" }}
        >
          Breakpoint
        </span>
      )}
    </span>
  );
}
