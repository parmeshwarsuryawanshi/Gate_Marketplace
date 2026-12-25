import { readDb } from "@/lib/server/db";
import { currentSession, currentUser } from "@/lib/server/session";
import { project } from "@/lib/server/project";

export const runtime = "nodejs";

export async function GET() {
  const [db, user, session] = await Promise.all([readDb(), currentUser(), currentSession()]);
  return Response.json({ state: project(db, user, session) });
}
