import { runAct } from "@/lib/server/act";
import { readDb } from "@/lib/server/db";
import { project } from "@/lib/server/project";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { currentUser, readSessionToken } from "@/lib/server/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ result: { ok: false, message: "Forbidden origin." } }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`act:${ip}`, { limit: 150, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json(
      { result: { ok: false, message: "Rate limit exceeded. Slow down slightly." } },
      { status: 429 }
    );
  }

  const [user, token, db] = await Promise.all([currentUser(), readSessionToken(), readDb()]);
  if (!user) {
    return Response.json({
      result: { ok: false, message: "Log in to continue." },
      state: project(db, null),
    });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const payload = await runAct(user, body, token);
  return Response.json(payload);
}
