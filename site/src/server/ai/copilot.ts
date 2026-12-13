import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import OpenAI from "openai";
import { getDb, schema } from "@/server/db";
import type { BreakpointRun } from "@/server/runs/types";

export const USER_DAILY_AI_LIMIT = 20;

export function getGuestDailyLimit(): number {
  const parsed = Number(process.env.GUEST_DAILY_AI_LIMIT || "50");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 50;
}

export function currentUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface CitationItem {
  label: string;
  href: string;
  detail: string;
}

export interface CopilotResponse {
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

export async function getDailyUsage(
  subjectKey: string,
  limitToday: number,
  now = new Date()
): Promise<{ used: number; remaining: number; limit: number }> {
  const db = await getDb();
  const dayKey = currentUtcDayKey(now);
  const rows = await db
    .select()
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.subjectKey, subjectKey), eq(schema.aiUsage.dayKey, dayKey)));
  const used = rows[0]?.count ?? 0;
  return {
    used,
    remaining: Math.max(0, limitToday - used),
    limit: limitToday
  };
}

export async function consumeDailyUsage(
  subjectKey: string,
  limitToday: number,
  now = new Date()
): Promise<{ allowed: boolean; used: number; remaining: number; limit: number }> {
  const db = await getDb();
  const dayKey = currentUtcDayKey(now);
  const rows = await db
    .select()
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.subjectKey, subjectKey), eq(schema.aiUsage.dayKey, dayKey)));
  const current = rows[0]?.count ?? 0;
  if (current >= limitToday) {
    return { allowed: false, used: current, remaining: 0, limit: limitToday };
  }
  if (rows[0]) {
    await db
      .update(schema.aiUsage)
      .set({ count: current + 1, updatedAt: now })
      .where(eq(schema.aiUsage.id, rows[0].id));
  } else {
    await db.insert(schema.aiUsage).values({
      id: crypto.randomUUID(),
      subjectKey,
      dayKey,
      count: 1,
      updatedAt: now
    });
  }
  return {
    allowed: true,
    used: current + 1,
    remaining: Math.max(0, limitToday - (current + 1)),
    limit: limitToday
  };
}

export async function checkRateLimit(
  bucketKey: string,
  maxPerHour: number,
  now = new Date()
): Promise<boolean> {
  const db = await getDb();
  const windowKey = now.toISOString().slice(0, 13);
  const rows = await db
    .select()
    .from(schema.rateLimits)
    .where(and(eq(schema.rateLimits.bucketKey, bucketKey), eq(schema.rateLimits.windowKey, windowKey)));
  const current = rows[0]?.count ?? 0;
  if (current >= maxPerHour) {
    return false;
  }
  if (rows[0]) {
    await db
      .update(schema.rateLimits)
      .set({ count: current + 1, updatedAt: now })
      .where(eq(schema.rateLimits.id, rows[0].id));
  } else {
    await db.insert(schema.rateLimits).values({
      id: crypto.randomUUID(),
      bucketKey,
      windowKey,
      count: 1,
      updatedAt: now
    });
  }
  return true;
}

export function buildNextFaultSuggestion(run: BreakpointRun): {
  edge: string;
  kind: string;
  rationale: string;
} {
  const tried = new Set(
    run.experiments.map((e) => `${e.Fault.Caller}>${e.Fault.Callee}:${e.Fault.Kind}`)
  );
  const faultKinds = ["latency", "partition", "crash", "error"];
  const mutatingEdges = [...run.graph.Edges].sort(
    (a, b) => Number(b.Mutates) - Number(a.Mutates) || b.Calls - a.Calls
  );
  for (const edge of mutatingEdges) {
    for (const kind of faultKinds) {
      const key = `${edge.Caller}>${edge.Callee}:${kind}`;
      if (!tried.has(key)) {
        return {
          edge: `${edge.Caller} > ${edge.Callee}`,
          kind,
          rationale: `${edge.Caller} -> ${edge.Callee} handles ${edge.Calls} baseline calls (mutates=${edge.Mutates}, idempotent=${edge.Idempotent}) and has not yet been tested with ${kind} in this run.`
        };
      }
    }
  }
  return {
    edge: "orders > notifications",
    kind: "partition",
    rationale: "All single-fault pairs in this budget were tested; next step is testing partition recovery on orders > notifications locally with the Go CLI."
  };
}

export function buildGroundedStubAnswer(question: string, run: BreakpointRun): {
  answer: string;
  citations: CitationItem[];
  suggestedNextFault: { edge: string; kind: string; rationale: string };
} {
  const citations: CitationItem[] = [];
  const lines: string[] = [];

  lines.push(
    `Simulated incident summary for ${run.title} (seed ${run.seed}, strategy ${run.strategy}, budget ${run.budget}):`
  );

  if (run.failures.length === 0) {
    lines.push(
      `No invariant violations were recorded across ${run.experimentsRun} experiments in this run.`
    );
  } else {
    lines.push(
      `The campaign ran ${run.experimentsRun} experiments over ${run.orderCount} seeded orders and uncovered ${run.failures.length} reproducible invariant failure${run.failures.length === 1 ? "" : "s"}:`
    );
    for (const failure of run.failures) {
      const edge = `${failure.trigger.Caller} > ${failure.trigger.Callee}`;
      const minOrder = failure.minimalOrders[0];
      lines.push(
        `- ${failure.invariant}: triggered by ${edge} (${failure.trigger.Kind}), detail "${failure.detail}". Minimized from ${failure.originalOrders.length} orders to ${failure.minimalOrders.length} order (${minOrder ? `${minOrder.ID}:${minOrder.SKU}:${minOrder.Qty}` : "1 order"}).`
      );
      citations.push({
        label: `${failure.invariant} (${edge}:${failure.trigger.Kind})`,
        href: `/app/scenarios/${run.id}`,
        detail: failure.command
      });
    }
  }

  const firstSpan = run.baselineSpans[0];
  const lastSpan = run.baselineSpans[run.baselineSpans.length - 1];
  if (firstSpan && lastSpan) {
    lines.push(
      `Baseline trace chronology spans ${run.baselineSpans.length} spans starting at ${firstSpan.caller} -> ${firstSpan.callee} (${firstSpan.name}) and closing at ${lastSpan.caller} -> ${lastSpan.callee} (${lastSpan.name}).`
    );
    citations.push({
      label: `Incident timeline (${run.baselineSpans.length} spans)`,
      href: `/app/timeline/${run.id}`,
      detail: `${firstSpan.name} through ${lastSpan.name}`
    });
  }

  const nextFault = buildNextFaultSuggestion(run);
  lines.push(
    `Suggested next fault to try: ${nextFault.edge} with ${nextFault.kind}. ${nextFault.rationale}`
  );
  citations.push({
    label: `Discovery ledger (${run.experimentsRun} experiments)`,
    href: `/app/discovery/${run.id}`,
    detail: run.cliCommand
  });

  if (question.toLowerCase().includes("compare") && run.comparison.length > 0) {
    const ranked = run.comparison.find((c) => c.Strategy === "ranked");
    const random = run.comparison.find((c) => c.Strategy === "random");
    if (ranked && random) {
      lines.push(
        `Baseline comparison (20 seeds, budget ${run.comparisonBudget}): ranked found failures in ${ranked.Found}/${ranked.Seeds} seeds (mean ${ranked.MeanToFirst.toFixed(2)} experiments to first), while random found ${random.Found}/${random.Seeds} (mean ${random.MeanToFirst.toFixed(2)}).`
      );
    }
  }

  lines.push(
    "Note: OPENAI_API_KEY is not configured in this environment, so this summary was generated directly from the real Go engine evidence bundle."
  );

  return {
    answer: lines.join("\n\n"),
    citations,
    suggestedNextFault: nextFault
  };
}

export async function runIncidentCopilot(params: {
  question: string;
  run: BreakpointRun;
  remainingToday: number;
  limitToday: number;
}): Promise<CopilotResponse> {
  const { question, run, remainingToday, limitToday } = params;
  const stub = buildGroundedStubAnswer(question, run);

  if (!process.env.OPENAI_API_KEY) {
    return {
      answer: stub.answer,
      citations: stub.citations,
      suggestedNextFault: stub.suggestedNextFault,
      mode: "stub",
      remainingToday,
      limitToday
    };
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_MODEL || "gpt-4.1-nano";
  const compactContext = {
    runId: run.id,
    seed: run.seed,
    strategy: run.strategy,
    budget: run.budget,
    experimentsRun: run.experimentsRun,
    failures: run.failures.map((f) => ({
      invariant: f.invariant,
      detail: f.detail,
      trigger: f.trigger,
      originalOrders: f.originalOrders.length,
      minimalOrders: f.minimalOrders,
      command: f.command
    })),
    edges: run.graph.Edges,
    comparison: run.comparison,
    suggestedNextFault: stub.suggestedNextFault
  };

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 450,
      messages: [
        {
          role: "system",
          content:
            "You are the Breakpoint Incident Copilot. Summarize incident chronologies from the provided simulated Go engine evidence and suggest the next fault to test. Cite exact invariant names, edges, and experiment counts. Never invent numbers outside the JSON context. Clearly state that results are simulated."
        },
        {
          role: "user",
          content: `Question: ${question}\n\nEvidence JSON:\n${JSON.stringify(compactContext)}`
        }
      ]
    });
    const text = completion.choices[0]?.message?.content?.trim();
    return {
      answer: text || stub.answer,
      citations: stub.citations,
      suggestedNextFault: stub.suggestedNextFault,
      mode: text ? "openai" : "stub",
      remainingToday,
      limitToday
    };
  } catch {
    return {
      answer: stub.answer,
      citations: stub.citations,
      suggestedNextFault: stub.suggestedNextFault,
      mode: "stub",
      remainingToday,
      limitToday
    };
  }
}
