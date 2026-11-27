import { NextResponse } from "next/server";
import { createSession, hashPassword, uid } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const password = String(body.password ?? "");
  if (!name || !email || password.length < 6) {
    return NextResponse.json(
      { error: "Nama, email wajib diisi dan password minimal 6 karakter." },
      { status: 400 }
    );
  }
  const db = readDB();
  if (db.users.some((u) => u.email === email)) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }
  const user = {
    id: uid("user-"),
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
    role: "user" as const,
    status: "active" as const,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  logActivity(db, user.id, "register", "users", user.id, `Registrasi ${email}`);
  writeDB(db);
  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}
