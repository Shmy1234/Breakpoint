import { toNextJsHandler } from "better-auth/next-js";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/server/ai/copilot";
import { auth } from "@/server/auth";

const handler = toNextJsHandler(auth);

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

async function verifyTurnstileToken(token: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return true;
  }
  if (!token) {
    return false;
  }
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token })
  });
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

export const GET = handler.GET;

export async function POST(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const ip = getClientIp(request);

  if (pathname.includes("/sign-in") || pathname.includes("/sign-up")) {
    const allowed = await checkRateLimit(`auth-ip:${ip}`, 40);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many authentication attempts from this IP. Please try again later." },
        { status: 429 }
      );
    }
  }

  if (pathname.includes("/sign-up") && process.env.TURNSTILE_SECRET_KEY) {
    const token = request.headers.get("x-turnstile-token");
    const verified = await verifyTurnstileToken(token);
    if (!verified) {
      return NextResponse.json(
        { error: "Turnstile verification is required to create an account." },
        { status: 403 }
      );
    }
  }

  return handler.POST(request);
}
