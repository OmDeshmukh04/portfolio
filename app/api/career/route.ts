import { todayIST, validEntry } from "@/lib/career/model";
import {
  authenticated,
  dashboardPassphrase,
  json,
  sameOrigin,
  sessionResponse,
  verifyPassphrase,
} from "@/lib/career/session";
import { readCareer, saveCareer } from "@/lib/career/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const unavailable = () => json({ error: "Cloud sync is unavailable." }, 503);
const forbidden = () => json({ error: "Unexpected request origin." }, 403);

function configured() {
  return process.env.BLOB_READ_WRITE_TOKEN ? dashboardPassphrase() : null;
}

async function readBody(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const secret = configured();
  if (!secret) return unavailable();
  if (!authenticated(request, secret))
    return json({ error: "Sign in to open your tracker." }, 401);
  try {
    const { records } = await readCareer();
    return json({ owner: "career", entries: Object.values(records) });
  } catch (error) {
    console.error(
      "Career dashboard storage unavailable",
      error instanceof Error ? error.name : "Unknown error",
    );
    return unavailable();
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const secret = configured();
  if (!secret) return unavailable();
  if (!authenticated(request, secret))
    return json({ error: "Sign in to save changes." }, 401);
  const body = await readBody(request);
  if (
    !body ||
    typeof body.key !== "string" ||
    body.key.length > 50 ||
    !Number.isSafeInteger(body.version) ||
    body.version < 0 ||
    !validEntry(body.key, body.value, todayIST())
  )
    return json({ error: "Check the dates, rating and fields." }, 400);
  try {
    const entry = await saveCareer({
      key: body.key,
      version: body.version,
      value: body.value,
    });
    return entry
      ? json(entry)
      : json({ error: "A newer edit has already been saved." }, 409);
  } catch (error) {
    console.error(
      "Career dashboard storage unavailable",
      error instanceof Error ? error.name : "Unknown error",
    );
    return unavailable();
  }
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return forbidden();
  const secret = configured();
  if (!secret) return unavailable();
  const body = await readBody(request);
  return verifyPassphrase(body?.passphrase, secret)
    ? sessionResponse(request, secret)
    : json({ error: "That passphrase did not match." }, 401);
}

export function DELETE(request: Request) {
  return sameOrigin(request) ? sessionResponse(request) : forbidden();
}
