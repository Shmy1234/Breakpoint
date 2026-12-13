import { NextRequest, NextResponse } from "next/server";
import { auth, GUEST_COOKIE_NAME } from "@/server/auth";

export async function POST(request: NextRequest) {
  try {
    await auth.api.signOut({ headers: request.headers });
  } catch {
    void 0;
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(GUEST_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });
  return response;
}
