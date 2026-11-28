import crypto from "crypto";
import { NextResponse } from "next/server";
import { hashPassword, uid } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mail";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { User } from "@/lib/types";

// Registrasi: akun dibuat dengan emailVerified=false + token verifikasi
// (berlaku 24 jam). User BELUM login otomatis — ia harus membuka tautan
// verifikasi dulu (lihat app/verify-email). Login password memblokir
// akun yang belum terverifikasi.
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
  const token = crypto.randomBytes(32).toString("hex");
  const user: User = {
    id: uid("user-"),
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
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
  const sent = await sendVerificationEmail(email, name, token);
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
