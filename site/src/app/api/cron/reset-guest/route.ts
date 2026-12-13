import { NextRequest, NextResponse } from "next/server";
import { getSessionContext, seedGuestWorkspace } from "@/server/auth";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    const itemsSeeded = await seedGuestWorkspace("nightly-cron");
    return NextResponse.json({ ok: true, itemsSeeded });
  }

  const session = await getSessionContext();
  if (session?.user.role === "admin") {
    const itemsSeeded = await seedGuestWorkspace(`admin:${session.user.id}`);
    return NextResponse.json({ ok: true, itemsSeeded });
  }

  if (!cronSecret) {
    return NextResponse.json(
      { error: "Cron secret is not configured; only authenticated admins may trigger a reset." },
      { status: 503 }
    );
  }
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
