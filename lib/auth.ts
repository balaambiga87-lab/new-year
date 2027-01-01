import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "lw_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

// Lightweight in-memory brute-force protection for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 1000 * 60 * 10; // 10 minutes

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(key: string) {
  loginAttempts.delete(key);
}

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) return null;
  return secret;
}

export function isAdminConfigured(): boolean {
  const hasUser = Boolean(process.env.ADMIN_USERNAME?.trim());
  const hasPass = Boolean(process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD?.trim());
  return hasUser && hasPass && Boolean(getSessionSecret());
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME?.trim();
  const secret = getSessionSecret();
  if (!expectedUser || !secret) return false;

  const userBuf = Buffer.from(username.trim(), "utf8");
  const expectedUserBuf = Buffer.from(expectedUser, "utf8");
  const userMatch =
    userBuf.length === expectedUserBuf.length && crypto.timingSafeEqual(userBuf, expectedUserBuf);

  let passMatch = false;
  const storedHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plainPass = process.env.ADMIN_PASSWORD;

  if (storedHash && storedHash.includes(":")) {
    const [salt, hex] = storedHash.split(":");
    if (salt && hex) {
      const derived = crypto.scryptSync(password, salt, 64);
      const expected = Buffer.from(hex, "hex");
      passMatch = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
    }
  } else if (plainPass) {
    const a = crypto.createHash("sha256").update(password).digest();
    const b = crypto.createHash("sha256").update(plainPass).digest();
    passMatch = crypto.timingSafeEqual(a, b);
  }

  return userMatch && passMatch;
}

type SessionPayload = { u: string; iat: number; exp: number };

function signPayload(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function createSessionToken(username: string): string {
  const secret = getSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const now = Date.now();
  const payload: SessionPayload = { u: username, iat: now, exp: now + SESSION_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded, secret);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.u || typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.url.startsWith("https://");
}

export function getSessionCookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}
