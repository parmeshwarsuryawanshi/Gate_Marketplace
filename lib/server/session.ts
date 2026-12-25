import { cookies } from "next/headers";
import { readDb } from "@/lib/server/db";
import { userForToken } from "@/lib/server/act";

export const SESSION_COOKIE = "gate_session";

export async function readSessionToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

export async function writeSessionToken(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionToken() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function currentSession() {
  const token = await readSessionToken();
  if (!token) return null;
  const db = await readDb();
  const now = new Date().toISOString();
  return db.sessions.find((item) => item.token === token && item.expires > now) ?? null;
}

export async function currentUser() {
  const token = await readSessionToken();
  const db = await readDb();
  return userForToken(db, token);
}
