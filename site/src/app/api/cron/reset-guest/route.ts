import { NextRequest, NextResponse } from "next/server";
import { seedGuestWorkspace } from "@/server/auth";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  const itemsSeeded = await seedGuestWorkspace("nightly-cron");
  return NextResponse.json({ ok: true, itemsSeeded });
}
