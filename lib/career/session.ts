import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const cookie = "career_session";
const lifetime = 7 * 24 * 60 * 60;

export function dashboardPassphrase() {
  const value = process.env.CAREER_DASHBOARD_PASSPHRASE;
  return value && value.length >= 24 ? value : null;
}

export function sameOrigin(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const { protocol, host } = new URL(origin);
    return (
      (protocol === "https:" || protocol === "http:") &&
      (host === new URL(request.url).host ||
        host === request.headers.get("host"))
    );
  } catch {
    return false;
  }
}

export function verifyPassphrase(value: unknown, expected: string) {
  if (typeof value !== "string" || value.length > 512) return false;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(value), digest(expected));
}

const signature = (value: string, secret: string) =>
  createHmac("sha256", secret)
    .update("career-session-v1:" + value)
    .digest();

export function authenticated(request: Request, secret: string) {
  const token = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((value) => value.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  if (!token || !/^\d{10}\.[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const [expires, mac] = token.split(".");
  const now = Math.floor(Date.now() / 1000);
  if (Number(expires) <= now || Number(expires) > now + lifetime) return false;
  const digest = Buffer.from(mac, "base64url");
  return (
    digest.length === 32 && timingSafeEqual(digest, signature(expires, secret))
  );
}

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function sessionResponse(request: Request, secret?: string) {
  const response = json({ signedIn: Boolean(secret) });
  const expires = String(Math.floor(Date.now() / 1000) + lifetime);
  response.cookies.set(
    cookie,
    secret
      ? expires + "." + signature(expires, secret).toString("base64url")
      : "",
    {
      httpOnly: true,
      secure:
        process.env.VERCEL === "1" ||
        new URL(request.url).protocol === "https:",
      sameSite: "strict",
      path: "/api/career",
      maxAge: secret ? lifetime : 0,
    },
  );
  return response;
}
