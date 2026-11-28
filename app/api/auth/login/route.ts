import { NextResponse } from "next/server";
import { createSession, verifyPassword } from "@/lib/auth";
import { readDB } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const db = await readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user || user.status !== "active" || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }
  // Penegakan verifikasi email di backend: akun yang belum memverifikasi
  // email tidak boleh masuk (kecuali admin seed yang selalu terverifikasi).
  if (!user.emailVerified) {
    return NextResponse.json(
      {
        error: "Email belum diverifikasi. Buka tautan verifikasi yang kami kirim ke email kamu, atau kirim ulang tautannya.",
        code: "EMAIL_NOT_VERIFIED",
        email: user.email,
      },
      { status: 403 }
    );
  }
  await createSession(user.id);
  return NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
