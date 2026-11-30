import { NextResponse } from "next/server";
import { createEmailVerificationToken, hashPassword, uid } from "@/lib/auth";
import { sendVerificationEmail, verificationUrl } from "@/lib/mail";
import { requestOrigin } from "@/lib/origin";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { User } from "@/lib/types";

// Registrasi: akun dibuat dengan emailVerified=false + token verifikasi
// MANDIRI bertanda tangan (berlaku 24 jam). Token membawa payload
// pendaftaran (nama, email, telepon, hash password) yang ditandatangani
// HMAC, sehingga tautan verifikasi tetap sah walau dibuka di instance
// serverless lain yang belum pernah melihat pendaftaran ini (di Vercel,
// DB demo per-instance di /tmp). Record pending tetap disimpan di DB
// lokal seperti sebelumnya agar blokir login EMAIL_NOT_VERIFIED dan
// kirim-ulang bekerja bila instance yang sama melayani semuanya.
// User BELUM login otomatis — ia harus membuka tautan verifikasi dulu
// (lihat app/verify-email).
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
  const db = await readDB();
  if (db.users.some((u) => u.email === email)) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }
  const passwordHash = hashPassword(password);
  const token = createEmailVerificationToken({ name, email, phone, passwordHash });
  const user: User = {
    id: uid("user-"),
    name,
    email,
    phone,
    passwordHash,
    role: "user",
    status: "active",
    emailVerified: false,
    verifyToken: token,
    verifyTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  logActivity(db, user.id, "register", "users", user.id, `Registrasi ${email} (menunggu verifikasi email)`);
  await writeDB(db);
  const link = verificationUrl(requestOrigin(req), token);
  const sent = await sendVerificationEmail(email, name, link);
  return NextResponse.json({
    ok: true,
    needsVerification: true,
    email,
    // Mode demo (tanpa provider email): tautan ditampilkan di halaman
    // "Cek email kamu" dengan label jelas. Mode email asli: link null.
    verificationLink: sent.mode === "demo" ? sent.link : null,
    demoMode: sent.mode === "demo",
  });
}
