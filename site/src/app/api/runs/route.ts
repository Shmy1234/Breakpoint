import { NextRequest, NextResponse } from "next/server";
import { findMatchingRun, listRunSummaries } from "@/server/runs/loader";

export async function GET(request: NextRequest) {
  const seedParam = request.nextUrl.searchParams.get("seed");
  const strategy = request.nextUrl.searchParams.get("strategy") || undefined;
  const budgetParam = request.nextUrl.searchParams.get("budget");

  if (seedParam || strategy || budgetParam) {
    const match = findMatchingRun({
      seed: seedParam ? Number(seedParam) : undefined,
      strategy,
      budget: budgetParam ? Number(budgetParam) : undefined
    });
    return NextResponse.json({ run: match });
  }

  return NextResponse.json({ runs: listRunSummaries() });
}
