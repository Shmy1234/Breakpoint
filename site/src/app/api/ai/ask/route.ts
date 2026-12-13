import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  consumeDailyUsage,
  getDailyUsage,
  getGuestDailyLimit,
  runIncidentCopilot,
  USER_DAILY_AI_LIMIT
} from "@/server/ai/copilot";
import { getSessionContext } from "@/server/auth";
import { loadRunById } from "@/server/runs/loader";

const askSchema = z.object({
  question: z.string().trim().min(2).max(600),
  runId: z.string().trim().min(1).default("ranked-seed-1234-b20"),
  turnstileToken: z.string().optional()
});

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function GET() {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const subjectKey = session.user.isGuest ? "guest-shared" : `user:${session.user.id}`;
  const limit = session.user.isGuest ? getGuestDailyLimit() : USER_DAILY_AI_LIMIT;
  const usage = await getDailyUsage(subjectKey, limit);
  return NextResponse.json({
    ...usage,
    mode: process.env.OPENAI_API_KEY ? "openai" : "stub",
    isGuest: session.user.isGuest
  });
}

export async function POST(request: NextRequest) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const ipAllowed = await checkRateLimit(`ai-ip:${ip}`, 60);
  if (!ipAllowed) {
    return NextResponse.json(
      {
        error: "Rate limit reached for this IP address. Try again next hour or inspect the run timeline directly.",
        code: "RATE_LIMITED"
      },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a question between 2 and 600 characters." }, { status: 400 });
  }

  if (session.user.isGuest && process.env.TURNSTILE_SECRET_KEY) {
    if (!parsed.data.turnstileToken) {
      return NextResponse.json({ error: "Verification token required for guest copilot." }, { status: 400 });
    }
    const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY,
        response: parsed.data.turnstileToken
      })
    });
    const verifyData = (await verifyRes.json()) as { success?: boolean };
    if (!verifyData.success) {
      return NextResponse.json({ error: "Verification failed. Please retry." }, { status: 403 });
    }
  }

  const run = loadRunById(parsed.data.runId) ?? loadRunById("ranked-seed-1234-b20");
  if (!run) {
    return NextResponse.json({ error: "Requested run evidence not found." }, { status: 404 });
  }

  const subjectKey = session.user.isGuest ? "guest-shared" : `user:${session.user.id}`;
  const limit = session.user.isGuest ? getGuestDailyLimit() : USER_DAILY_AI_LIMIT;
  const usage = await consumeDailyUsage(subjectKey, limit);
  if (!usage.allowed) {
    return NextResponse.json(
      {
        error: session.user.isGuest
          ? `The shared guest copilot reached its daily limit of ${limit} requests. Sign up for a personal quota of ${USER_DAILY_AI_LIMIT}/day, or inspect the incident timeline and minimized scenarios directly.`
          : `You reached your daily copilot limit of ${limit} requests. Your quota resets at 00:00 UTC; every run, timeline, and minimized scenario stays available offline.`,
        code: "DAILY_CAP_REACHED",
        remainingToday: 0,
        limitToday: limit
      },
      { status: 429 }
    );
  }

  const result = await runIncidentCopilot({
    question: parsed.data.question,
    run,
    remainingToday: usage.remaining,
    limitToday: usage.limit
  });

  return NextResponse.json(result);
}
