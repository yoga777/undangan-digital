import crypto from "crypto";
import { cookies } from "next/headers";
import { readDB } from "./store";
import type { User } from "./types";

export { hashPassword, verifyPassword, uid } from "./password";

// ---------------------------------------------------------------------------
// Sesi STATELESS: cookie bertanda tangan HMAC-SHA256.
//
// Dulu sesi disimpan server-side di db.sessions (file JSON). Di Vercel
// serverless itu rusak: file DB di /tmp bersifat per-instance dan ephemeral,
// jadi sesi yang ditulis instance A tidak dikenal instance B — user terpental
// kembali ke /login. Sekarang cookie membawa payload { uid, exp } yang
// ditandatangani HMAC; server cukup memverifikasi tanda tangan lalu memuat
// user dari DB (user seed ada di setiap instance). Tidak ada state sesi
// server-side sama sekali.
//
// SESSION_SECRET wajib diisi di produksi (Vercel > Settings > Environment
// Variables). Tanpa env itu dipakai konstanta demo di bawah — cukup untuk
// demo, TIDAK aman untuk produksi karena siapa pun bisa memalsukan cookie.
// ---------------------------------------------------------------------------
const SESSION_SECRET =
  process.env.SESSION_SECRET ?? "undangan-demo-session-secret-ganti-di-produksi";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function sign(payloadPart: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadPart)
    .digest("base64url");
}

// Helper tanda tangan generik (HMAC yang sama seperti sesi & token
// verifikasi) untuk token mandiri lain — saat ini dipakai cookie
// "draft_carry" (lib/draftCarry.ts).
export function signTokenPayload(payloadPart: string): string {
  return sign(payloadPart);
}

export function verifyTokenSignature(
  payloadPart: string,
  signature: string
): boolean {
  const expected = sign(payloadPart);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  return (
    sigBuf.length === expBuf.length &&
    crypto.timingSafeEqual(sigBuf, expBuf)
  );
}

export async function createSession(userId: string): Promise<string> {
  const payload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const token = `${payloadPart}.${sign(payloadPart)}`;
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return token;
}

// ---------------------------------------------------------------------------
// Token verifikasi email MANDIRI (self-contained), ditandatangani HMAC yang
// sama seperti cookie sesi.
//
// Masalah lama: token verifikasi berupa string acak yang hanya disimpan di
// DB lokal (di Vercel: file /tmp PER-INSTANCE). User mendaftar di instance
// A, membuka tautan dan dilayani instance B yang DB-nya masih seed kosong
// -> "Tautan verifikasi tidak valid". Sekarang payload pendaftaran
// { name, email, phone, passwordHash, exp } ikut di dalam token yang
// ditandatangani server: endpoint verifikasi cukup memvalidasi tanda
// tangan, lalu menandai user terverifikasi bila record-nya ada, atau
// MEMBUAT akun terverifikasi dari payload bila record-nya belum ada di
// instance ini. Alur daftar -> verifikasi -> login jadi tahan beda
// instance tanpa database bersama.
// ---------------------------------------------------------------------------
export interface EmailVerificationPayload {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  exp: number; // unix seconds
}

export function createEmailVerificationToken(
  data: Omit<EmailVerificationPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 // 24 jam
): string {
  const payload: EmailVerificationPayload = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  return `${payloadPart}.${sign(payloadPart)}`;
}

export type ParseVerificationResult =
  | { status: "ok"; payload: EmailVerificationPayload }
  | { status: "expired" }
  | { status: "invalid" };

export function parseEmailVerificationToken(
  token: string
): ParseVerificationResult {
  const parts = token.split(".");
  if (parts.length !== 2) return { status: "invalid" };
  const [payloadPart, signature] = parts;
  const expected = sign(payloadPart);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return { status: "invalid" };
  }
  let payload: Partial<EmailVerificationPayload>;
  try {
    payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf-8")
    ) as Partial<EmailVerificationPayload>;
  } catch {
    return { status: "invalid" };
  }
  if (
    typeof payload.name !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.phone !== "string" ||
    typeof payload.passwordHash !== "string" ||
    typeof payload.exp !== "number"
  ) {
    return { status: "invalid" };
  }
  if (payload.exp < Math.floor(Date.now() / 1000)) return { status: "expired" };
  return { status: "ok", payload: payload as EmailVerificationPayload };
}

export async function destroySession(): Promise<void> {
  // Stateless: cukup hapus cookie; tidak ada state server yang dibersihkan.
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadPart, signature] = parts;

  // Verifikasi tanda tangan (constant-time).
  const expected = sign(payloadPart);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  let payload: { uid?: unknown; exp?: unknown };
  try {
    payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
  if (typeof payload.uid !== "string" || typeof payload.exp !== "number") {
    return null;
  }
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;

  const db = await readDB();
  const user = db.users.find((u) => u.id === payload.uid) ?? null;
  if (!user || user.status !== "active") return null;
  return user;
}
