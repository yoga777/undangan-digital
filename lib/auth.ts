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
