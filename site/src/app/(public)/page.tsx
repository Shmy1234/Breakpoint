import React from "react";
import { ArrowRight } from "lucide-react";
import { StormFrontScenery } from "@/components/scenery/StormFrontScenery";
import { MotionButton } from "@/components/ui/MotionButton";
import { UseCaseCarousel, type UseCaseSlide } from "@/components/ui/UseCaseCarousel";
import { loadRunById } from "@/server/runs/loader";

export default function HomePage() {
  const seedRun = loadRunById("ranked-seed-1234-b20");
  const failures = seedRun?.failures ?? [];
  const rankedStats = seedRun?.comparison.find((c) => c.Strategy === "ranked");
  const randomStats = seedRun?.comparison.find((c) => c.Strategy === "random");

  const slides: UseCaseSlide[] = [
    ...failures.slice(0, 3).map((failure) => ({
      id: failure.invariant,
      title: `Invariant violation: ${failure.invariant}`,
      edge: `${failure.trigger.Caller} > ${failure.trigger.Callee}`,
      faultKind: failure.trigger.Kind,
      outcome: `Simulated checkout run detected "${failure.detail}" and reduced the failing workload from ${failure.originalOrders.length} orders to ${failure.minimalOrders.length} order with ${failure.minimalFaults.length} fault.`,
      metric: `Reduced ${failure.originalOrders.length} -> ${failure.minimalOrders.length} orders (replay-verified, simulated)`,
      command: failure.command,
      demoHref: `/api/auth/guest?next=/app/scenarios/${seedRun?.id || "ranked-seed-1234-b20"}`,
      steps: failure.reductionSteps.map((s) => `${s.count} orders`)
    })),
    {
      id: "strategy-comparison",
      title: "Ranked vs random strategy baseline",
      edge: "orders > inventory",
      faultKind: "20-seed comparison",
      outcome: `Across 20 simulated seeds at budget ${seedRun?.comparisonBudget ?? 5}, ranked discovery found failures in ${rankedStats?.Found ?? 20}/${rankedStats?.Seeds ?? 20} seeds (mean ${(rankedStats?.MeanToFirst ?? 1).toFixed(2)} experiments to first) vs ${randomStats?.Found ?? 19}/${randomStats?.Seeds ?? 20} for random (mean ${(randomStats?.MeanToFirst ?? 2.21).toFixed(2)}).`,
      metric: `${seedRun?.distinctFailures ?? 3} distinct invariants in ${seedRun?.experimentsRun ?? 20} experiments (seed ${seedRun?.seed ?? 1234})`,
      command: "go run ./cmd/breakpoint compare -repeats 20 -budget 5",
      demoHref: `/api/auth/guest?next=/app/reports/${seedRun?.id || "ranked-seed-1234-b20"}`,
      steps: ["ranked 20/20", "random 19/20", "exhaustive 20/20"]
    }
  ];

  return (
    <div>
      <section className="relative border-b bp-divider overflow-hidden">
        <StormFrontScenery className="absolute inset-0 w-full h-full" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-2xl flex flex-col gap-5">
            <p className="text-sm font-medium m-0" style={{ color: "var(--bp-accent)" }}>
              Make reliability failures small enough to explain.
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold leading-tight m-0">
              Rank trace-derived fault experiments and minimize every failure to one replay.
            </h1>
            <p className="text-base leading-relaxed bp-muted m-0">
              Breakpoint inspects simulated checkout spans, injects isolated faults on mutating edges,
              reduces failing workloads from 8 orders to 1 order, and verifies replay before reporting.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <MotionButton
                href="/api/auth/guest?next=/app"
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Try the demo
              </MotionButton>
              <span className="text-xs font-mono bp-muted">
                Pre-computed Go engine runs (simulated fixture)
              </span>
            </div>
          </div>
        </div>
      </section>

      <UseCaseCarousel slides={slides} />
    </div>
  );
}
