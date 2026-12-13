"use client";

import React from "react";
import { useTheme, type ThemeMode } from "./ThemeProvider";

export function ThemeSelector() {
  const { mode, setMode } = useTheme();
  const options: { value: ThemeMode; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" }
  ];
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color mode">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={mode === opt.value}
          onClick={() => setMode(opt.value)}
          className="min-h-11 px-4 rounded-md border text-sm font-medium cursor-pointer"
          style={{
            backgroundColor:
              mode === opt.value ? "var(--bp-surface-elevated)" : "var(--bp-bg)",
            borderColor: mode === opt.value ? "var(--bp-accent)" : "var(--bp-divider)",
            color: mode === opt.value ? "var(--bp-accent)" : "var(--bp-text)"
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
