"use client";

import React, { useEffect, useRef, useState } from "react";

interface StormFrontSceneryProps {
  staticMode?: boolean;
  className?: string;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export function StormFrontScenery({ staticMode = false, className = "" }: StormFrontSceneryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scrollOffset, setScrollOffset] = useState(0);

  useEffect(() => {
    if (staticMode) {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      return;
    }
    let ticking = false;
    const onScroll = () => {
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrollOffset(Math.min(180, window.scrollY * 0.22));
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [staticMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    const reduced = staticMode || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = container.clientWidth || 960;
    let height = container.clientHeight || 420;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 960;
      height = container.clientHeight || 420;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = width < 640 ? 38 : 72;
    const drops: RainDrop[] = Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 9301 + 49297) % 233280;
      const frac = seed / 233280;
      return {
        x: ((idx * 37.3) % 100) * 0.01 * width,
        y: frac * height,
        len: 14 + (idx % 5) * 4,
        speed: 4.5 + (idx % 4) * 1.4,
        alpha: 0.16 + (idx % 3) * 0.08
      };
    });

    let cachedStreakColor =
      getComputedStyle(document.documentElement).getPropertyValue("--bp-rain-streak").trim() ||
      "rgba(157, 175, 188, 0.25)";

    const themeObserver = new MutationObserver(() => {
      cachedStreakColor =
        getComputedStyle(document.documentElement).getPropertyValue("--bp-rain-streak").trim() ||
        "rgba(157, 175, 188, 0.25)";
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    const drawFrame = (advance: boolean) => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = cachedStreakColor;
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";

      for (const drop of drops) {
        if (advance) {
          drop.y += drop.speed;
          drop.x -= drop.speed * 0.24;
          if (drop.y > height + 20) {
            drop.y = -drop.len;
            drop.x = ((drop.x + width + 40) % (width + 80)) - 20;
          }
          if (drop.x < -20) {
            drop.x = width + 10;
          }
        }
        ctx.globalAlpha = drop.alpha;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.24, drop.y + drop.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    drawFrame(false);
    if (reduced) {
      return () => {
        themeObserver.disconnect();
      };
    }

    let inView = true;
    let frameId = 0;
    let lastTick = 0;

    const loop = (now: number) => {
      if (inView && !document.hidden) {
        if (now - lastTick >= 33) {
          drawFrame(true);
          lastTick = now;
        }
        frameId = window.requestAnimationFrame(loop);
      } else {
        frameId = 0;
      }
    };

    const start = () => {
      if (!frameId && inView && !document.hidden) {
        frameId = window.requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          start();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const onVisibility = () => {
      if (!document.hidden) {
        start();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);
    const startTimer = window.setTimeout(start, 600);

    return () => {
      window.clearTimeout(startTimer);
      themeObserver.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [staticMode]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative overflow-hidden pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{ transform: staticMode ? undefined : `translateY(${scrollOffset * 0.18}px)` }}
      >
        <path
          d="M0 110 C220 70 380 150 610 118 C850 84 1060 32 1440 94 L1440 420 L0 420 Z"
          fill="var(--bp-cloud-back)"
          opacity="0.7"
        />
      </svg>

      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{ transform: staticMode ? undefined : `translateY(${scrollOffset * 0.34}px)` }}
      >
        <path
          d="M0 185 C260 145 480 215 760 170 C1020 128 1220 178 1440 148 L1440 420 L0 420 Z"
          fill="var(--bp-cloud-mid)"
          opacity="0.72"
        />
      </svg>

      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{ transform: staticMode ? undefined : `translateY(${scrollOffset * 0.52}px)` }}
      >
        <path
          d="M0 265 C300 232 540 288 860 245 C1120 210 1290 256 1440 236 L1440 420 L0 420 Z"
          fill="var(--bp-cloud-front)"
          opacity="0.65"
        />
        <line
          x1="0"
          y1="264"
          x2="1440"
          y2="235"
          stroke="var(--bp-accent)"
          strokeWidth="1.5"
          strokeOpacity="0.32"
        />
      </svg>

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
