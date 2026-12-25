import { runAuth, runLogout } from "@/lib/server/act";
import { readDb } from "@/lib/server/db";
import { project } from "@/lib/server/project";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { clearSessionToken, readSessionToken, writeSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ result: { ok: false, message: "Forbidden origin." } }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`auth:${ip}`, { limit: 25, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json(
      { result: { ok: false, message: "Too many authentication attempts. Try again shortly." } },
      { status: 429 }
    );
  }

  const body = (await request.json()) as Record<string, unknown>;
  const kind = body.kind;
  if (kind === "logout") {
    await runLogout(await readSessionToken());
    await clearSessionToken();
    const db = await readDb();
    return Response.json({ result: { ok: true, message: "Logged out." }, state: project(db, null) });
  }
  if (kind !== "login" && kind !== "signup") {
    return Response.json({ result: { ok: false, message: "Unknown request." } }, { status: 400 });
  }
  const result = await runAuth(kind, body);
  if (!result.ok || !result.token) {
    return Response.json({ result });
  }
  await writeSessionToken(result.token);
  const db = await readDb();
  const user = db.users.find((item) => item.id === result.userId) ?? null;
  const session = db.sessions.find((item) => item.token === result.token) ?? null;
  return Response.json({
    result: { ok: true, message: result.message },
    state: project(db, user, session),
  });
}
