import crypto from "crypto";
import { cookies } from "next/headers";
import { readDB, writeDB } from "./store";
import type { User } from "./types";

export { hashPassword, verifyPassword, uid } from "./password";

export async function createSession(userId: string): Promise<string> {
  const db = readDB();
  const token = crypto.randomBytes(32).toString("hex");
  db.sessions.push({ token, userId, createdAt: new Date().toISOString() });
  writeDB(db);
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (token) {
    const db = readDB();
    db.sessions = db.sessions.filter((s) => s.token !== token);
    writeDB(db);
  }
  cookieStore.delete("session");
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;
  const db = readDB();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) ?? null;
}
