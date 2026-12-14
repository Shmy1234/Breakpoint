import React from "react";
import { ArrowRight } from "lucide-react";
import { StormFrontScenery } from "@/components/scenery/StormFrontScenery";
import { MotionButton } from "@/components/ui/MotionButton";
import { UseCaseCarousel, type UseCaseSlide } from "@/components/ui/UseCaseCarousel";
import { loadRunById } from "@/server/runs/loader";

export default function HomePage() {
  const seedRun = loadRunById("ranked-seed-1234-b20");
  const failures = seedRun?.failures ?? [];
  const example = failures[0];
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
    ...(seedRun && rankedStats && randomStats ? [{
      id: "strategy-comparison",
      title: "Ranked vs random strategy baseline",
      edge: "orders > inventory",
      faultKind: "Seed comparison",
      outcome: `Across ${rankedStats.Seeds} simulated seeds at budget ${seedRun.comparisonBudget}, ranked discovery found failures in ${rankedStats.Found}/${rankedStats.Seeds} seeds (mean ${(rankedStats.MeanToFirst).toFixed(2)} experiments to first) vs ${randomStats.Found}/${randomStats.Seeds} for random (mean ${(randomStats.MeanToFirst).toFixed(2)}).`,
      metric: `${seedRun.distinctFailures} distinct invariants in ${seedRun.experimentsRun} experiments (seed ${seedRun.seed})`,
      command: `go run ./cmd/breakpoint compare -repeats ${rankedStats.Seeds} -budget ${seedRun.comparisonBudget}`,
      demoHref: `/api/auth/guest?next=/app/reports/${seedRun?.id || "ranked-seed-1234-b20"}`,
      steps: seedRun.comparison.map(row => `${row.Strategy} ${row.Found}/${row.Seeds}`)
    }] : [])
  ];

  return (
    <div>
      <section className="relative border-b bp-divider overflow-hidden">
        <StormFrontScenery className="absolute inset-0 w-full h-full" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid lg:grid-cols-[1.55fr_1fr] items-center gap-10">
          <div className="max-w-2xl flex flex-col gap-5">
            <p className="text-sm font-medium m-0" style={{ color: "var(--bp-accent)" }}>
              Make reliability failures small enough to explain.
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold leading-tight m-0">
              Trace a checkout failure down to one replay.
            </h1>
            <p className="text-base leading-relaxed bp-muted m-0">
              Breakpoint inspects simulated checkout spans, injects isolated faults on mutating edges,
              reduces failing workloads from 8 orders to 1 order, and verifies replay before reporting.
            </p>
            {rankedStats && randomStats && (
              <p className="text-sm font-medium m-0">
                On simulated checkout, ranked discovery found a failure in {rankedStats.Found}/{rankedStats.Seeds} seeds.
                The first failure took {rankedStats.MeanToFirst.toFixed(2)} experiments on average
                versus {randomStats.MeanToFirst.toFixed(2)} for random search among successful runs.
              </p>
            )}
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
          {example && (
            <figure className="bp-trace bp-surface rounded-2xl p-6 m-0 font-mono text-sm">
              <figcaption className="flex justify-between bp-muted text-xs uppercase tracking-widest">
                <span>Fault reduction</span><span>Seed {seedRun?.seed}</span>
              </figcaption>
              <div className="text-lg font-semibold mt-6">{example.trigger.Caller} &rarr; {example.trigger.Callee}</div>
              <div className="text-xs mb-6" style={{ color: "var(--bp-danger)" }}>{example.trigger.Kind}</div>
              {example.reductionSteps.map((step, index) => (
                <div key={index} className="flex gap-3 items-center my-3">
                  <span className="w-20">{step.count} {step.count === 1 ? "order" : "orders"}</span>
                  <div className="grid grid-cols-8 gap-1 flex-1" aria-hidden>
                    {example.originalOrders.map((order, i) => (
                      <i key={order.ID} className={i < step.count ? "active" : ""} style={{ animationDelay: (index * 180 + i * 35) + "ms" }} />
                    ))}
                  </div>
                </div>
              ))}
              <div className="mt-6 border-t bp-divider pt-4 text-xs" style={{ color: "var(--bp-ok)" }}>Replay verified &middot; {example.invariant}</div>
            </figure>
          )}
        </div>
      </section>

      <UseCaseCarousel slides={slides} />
    </div>
  );
}
