import { NextRequest, NextResponse } from "next/server";
import { createGuestSessionToken, GUEST_COOKIE_NAME } from "@/server/auth";

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/app")) {
    return "/app";
  }
  return raw;
}

function isSecureRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) {
    return forwarded.split(",")[0].trim() === "https";
  }
  return request.nextUrl.protocol === "https:";
}

function resolveOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = isSecureRequest(request) ? "https" : "http";
  return host ? `${proto}://${host}` : request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const token = await createGuestSessionToken();
  const nextPath = safeNextPath(request.nextUrl.searchParams.get("next"));
  const response = NextResponse.redirect(new URL(nextPath, resolveOrigin(request)));
  response.cookies.set(GUEST_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 60 * 60 * 24
  });
  return response;
}

export async function POST(request: NextRequest) {
  const token = await createGuestSessionToken();
  let nextPath = "/app";
  try {
    const body = (await request.json()) as { next?: string };
    nextPath = safeNextPath(body.next ?? null);
  } catch {
    nextPath = "/app";
  }
  const response = NextResponse.json({ ok: true, redirectTo: nextPath });
  response.cookies.set(GUEST_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 60 * 60 * 24
  });
  return response;
}
