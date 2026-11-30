import { cookies } from "next/headers";
import { signTokenPayload, verifyTokenSignature } from "./auth";
import type { Invitation } from "./types";

// ---------------------------------------------------------------------------
// Cookie "draft_carry": salinan MANDIRI bertanda tangan dari draft undangan
// yang baru dibuat, dibawa oleh browser pemiliknya.
//
// Masalah yang diperbaiki (sama seperti bug verifikasi email): POST draft
// menulis ke DB /tmp instance A, lalu render halaman editor dilayani
// instance B yang DB-nya masih seed kosong -> undangan tidak ditemukan ->
// 404. Dengan cookie ini:
// - Halaman editor/preview yang tidak menemukan undangan di DB membaca
//   draft dari cookie (setelah verifikasi tanda tangan + id + pemilik),
//   jadi editor tetap terbuka di instance mana pun.
// - Simpan pertama (PATCH) di instance lain MENYEMBUHKAN diri: draft dari
//   cookie dimasukkan ke DB instance itu lebih dulu, baru patch diterapkan
//   — sejak itu undangan ada sebagai record normal.
//
// Cookie httpOnly, berlaku 24 jam, path "/" agar ikut terkirim ke halaman
// /dashboard/* maupun endpoint /api/invitations/*. Isinya hanya draft milik
// si pembuat sendiri dan ditandatangani HMAC (rahasia yang sama seperti
// cookie sesi), jadi tidak bisa dipalsukan/ditukar ke akun lain.
// ---------------------------------------------------------------------------

export const DRAFT_CARRY_COOKIE = "draft_carry";
export const DRAFT_CARRY_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 jam

interface DraftCarryPayload {
  inv: Invitation;
  exp: number; // unix seconds
}

export function createDraftCarryToken(inv: Invitation): string {
  const payload: DraftCarryPayload = {
    inv,
    exp: Math.floor(Date.now() / 1000) + DRAFT_CARRY_MAX_AGE_SECONDS,
  };
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  return `${payloadPart}.${signTokenPayload(payloadPart)}`;
}

export function parseDraftCarryToken(token: string): Invitation | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadPart, signature] = parts;
  if (!verifyTokenSignature(payloadPart, signature)) return null;
  let payload: Partial<DraftCarryPayload>;
  try {
    payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf-8")
    ) as Partial<DraftCarryPayload>;
  } catch {
    return null;
  }
  if (typeof payload.exp !== "number") return null;
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;
  const inv = payload.inv;
  if (!inv || typeof inv.id !== "string" || typeof inv.userId !== "string") {
    return null;
  }
  if (inv.status !== "draft") return null;
  return inv as Invitation;
}

// Baca draft dari cookie untuk id + pemilik tertentu. Mengembalikan null
// bila cookie tidak ada / tidak valid / id atau pemilik tidak cocok.
export async function getCarriedDraft(
  invitationId: string,
  userId: string
): Promise<Invitation | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(DRAFT_CARRY_COOKIE)?.value;
  if (!token) return null;
  const inv = parseDraftCarryToken(token);
  if (!inv) return null;
  if (inv.id !== invitationId || inv.userId !== userId) return null;
  return inv;
}
