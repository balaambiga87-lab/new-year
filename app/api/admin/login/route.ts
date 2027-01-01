import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  checkLoginRateLimit,
  clearLoginFailures,
  createSessionToken,
  getSessionCookieOptions,
  isAdminConfigured,
  recordLoginFailure,
  verifyAdminCredentials,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin login is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET in .env.local." },
      { status: 503 }
    );
  }

  const clientKey = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkLoginRateLimit(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${limit.retryAfterSec} seconds.` },
      { status: 429 }
    );
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username.trim() || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  if (!verifyAdminCredentials(username, password)) {
    recordLoginFailure(clientKey);
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  clearLoginFailures(clientKey);
  const token = createSessionToken(username.trim());
  const res = NextResponse.json({ ok: true, username: username.trim() });
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
  return res;
}
