import { NextResponse } from "next/server";
import { createSession, verifyPassword } from "@/lib/auth";
import { readDB } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const db = readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user || user.status !== "active" || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }
  await createSession(user.id);
  return NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
