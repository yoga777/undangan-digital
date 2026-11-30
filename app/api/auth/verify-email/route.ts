import { NextResponse } from "next/server";
import {
  createEmailVerificationToken,
  parseEmailVerificationToken,
  uid,
} from "@/lib/auth";
import { sendVerificationEmail, verificationUrl } from "@/lib/mail";
import { requestOrigin } from "@/lib/origin";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { User } from "@/lib/types";

const EXPIRED_MESSAGE =
  "Tautan verifikasi sudah kedaluwarsa. Minta tautan baru lewat tombol kirim ulang di halaman masuk.";
const INVALID_MESSAGE =
  "Tautan verifikasi tidak valid atau sudah pernah dipakai.";

// POST { token } -> verifikasi email. Dipakai halaman /verify-email.
//
// Urutan pemeriksaan:
// 1. Token MANDIRI bertanda tangan (format sekarang): validasi tanda
//    tangan + masa berlaku dari token itu sendiri, TANPA bergantung pada
//    record server. Bila user ada di DB lokal -> tandai terverifikasi.
//    Bila belum ada (pendaftaran terjadi di instance serverless lain),
//    BUAT akun terverifikasi dari payload token. Inilah perbaikan untuk
//    kegagalan "tautan tidak valid" di Vercel (DB demo per-instance).
// 2. Token lama (string acak tersimpan di DB, sebelum perubahan ini):
//    dicari di verifyToken seperti perilaku lama.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token ?? "");
  if (!token) {
    return NextResponse.json({ error: "Token verifikasi tidak ada." }, { status: 400 });
  }

  const parsed = parseEmailVerificationToken(token);
  if (parsed.status === "expired") {
    return NextResponse.json({ error: EXPIRED_MESSAGE }, { status: 410 });
  }
  if (parsed.status === "ok") {
    const { payload } = parsed;
    const email = payload.email.trim().toLowerCase();
    const db = await readDB();
    let user = db.users.find((u) => u.email === email);
    if (user) {
      user.emailVerified = true;
      user.verifyToken = null;
      user.verifyTokenExpiresAt = null;
      logActivity(db, user.id, "verify_email", "users", user.id, `Email terverifikasi: ${user.email}`);
    } else {
      // Kasus beda instance: pendaftaran tidak ada di DB instance ini.
      // Buat akun terverifikasi langsung dari payload token bertanda tangan.
      user = {
        id: uid("user-"),
        name: payload.name,
        email,
        phone: payload.phone,
        passwordHash: payload.passwordHash,
        role: "user",
        status: "active",
        emailVerified: true,
        verifyToken: null,
        verifyTokenExpiresAt: null,
        createdAt: new Date().toISOString(),
      } as User;
      db.users.push(user);
      logActivity(db, user.id, "verify_email", "users", user.id, `Email terverifikasi (akun dibuat dari token mandiri): ${email}`);
    }
    await writeDB(db);
    return NextResponse.json({ ok: true, email });
  }

  // Kompatibilitas token lama: string acak yang tersimpan di DB.
  const db = await readDB();
  const user = db.users.find((u) => u.verifyToken && u.verifyToken === token);
  if (!user) {
    return NextResponse.json({ error: INVALID_MESSAGE }, { status: 400 });
  }
  if (user.verifyTokenExpiresAt && new Date(user.verifyTokenExpiresAt) < new Date()) {
    return NextResponse.json({ error: EXPIRED_MESSAGE }, { status: 410 });
  }
  user.emailVerified = true;
  user.verifyToken = null;
  user.verifyTokenExpiresAt = null;
  logActivity(db, user.id, "verify_email", "users", user.id, `Email terverifikasi: ${user.email}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, email: user.email });
}

// PUT { email } -> kirim ulang tautan verifikasi (token mandiri baru,
// 24 jam). Dipakai dari pemberitahuan "Email belum diverifikasi" saat
// login. Di mode demo, tautan dikembalikan agar bisa ditampilkan ke user.
//
// Token baru dibuat dari record pending lokal (nama/telepon/hash password
// hanya tersimpan di sana). Bila email tidak punya record di instance ini
// — misalnya pendaftaran terjadi di instance lain dan belum terverifikasi
// di sini — kirim ulang tidak mungkin; minta user mendaftar ulang dengan
// pesan yang ramah, jangan crash.
export async function PUT(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const db = await readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user) {
    return NextResponse.json(
      {
        error:
          "Email tidak ditemukan di server ini. Silakan daftar ulang agar tautan verifikasi baru bisa dibuat untukmu.",
      },
      { status: 404 }
    );
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }
  const token = createEmailVerificationToken({
    name: user.name,
    email: user.email,
    phone: user.phone,
    passwordHash: user.passwordHash,
  });
  user.verifyToken = token;
  user.verifyTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  logActivity(db, user.id, "resend_verification", "users", user.id, `Kirim ulang verifikasi: ${email}`);
  await writeDB(db);
  const link = verificationUrl(requestOrigin(req), token);
  const sent = await sendVerificationEmail(email, user.name, link);
  return NextResponse.json({
    ok: true,
    verificationLink: sent.mode === "demo" ? sent.link : null,
    demoMode: sent.mode === "demo",
  });
}
