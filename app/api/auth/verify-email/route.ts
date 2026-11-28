import crypto from "crypto";
import { NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/mail";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST { token } -> verifikasi email. Dipakai halaman /verify-email.
// Token tidak ditemukan -> 400; token kedaluwarsa -> 410.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token ?? "");
  if (!token) {
    return NextResponse.json({ error: "Token verifikasi tidak ada." }, { status: 400 });
  }
  const db = await readDB();
  const user = db.users.find((u) => u.verifyToken && u.verifyToken === token);
  if (!user) {
    return NextResponse.json(
      { error: "Tautan verifikasi tidak valid atau sudah pernah dipakai." },
      { status: 400 }
    );
  }
  if (user.verifyTokenExpiresAt && new Date(user.verifyTokenExpiresAt) < new Date()) {
    return NextResponse.json(
      { error: "Tautan verifikasi sudah kedaluwarsa. Minta tautan baru lewat tombol kirim ulang di halaman masuk." },
      { status: 410 }
    );
  }
  user.emailVerified = true;
  user.verifyToken = null;
  user.verifyTokenExpiresAt = null;
  logActivity(db, user.id, "verify_email", "users", user.id, `Email terverifikasi: ${user.email}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, email: user.email });
}

// POST { email } -> kirim ulang tautan verifikasi (token baru, 24 jam).
// Dipakai dari pemberitahuan "Email belum diverifikasi" saat login.
// Di mode demo, tautan dikembalikan agar bisa ditampilkan ke user.
export async function PUT(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const db = await readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user) {
    return NextResponse.json({ error: "Email tidak ditemukan." }, { status: 404 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }
  const token = crypto.randomBytes(32).toString("hex");
  user.verifyToken = token;
  user.verifyTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  logActivity(db, user.id, "resend_verification", "users", user.id, `Kirim ulang verifikasi: ${email}`);
  await writeDB(db);
  const sent = await sendVerificationEmail(email, user.name, token);
  return NextResponse.json({
    ok: true,
    verificationLink: sent.mode === "demo" ? sent.link : null,
    demoMode: sent.mode === "demo",
  });
}
