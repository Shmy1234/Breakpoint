"use client";

import { useEffect, useRef } from "react";
import { animate } from "motion";

export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(0, value, {
      duration: 0.65,
      onUpdate: n => { node.textContent = String(Math.round(n)); }
    });
    return () => controls.stop();
  }, [value]);
  return <span ref={ref} aria-label={String(value)}>{value}</span>;
}
