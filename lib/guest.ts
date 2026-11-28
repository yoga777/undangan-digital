import crypto from "crypto";

// ---------------------------------------------------------------------------
// Kunci tautan tamu & token akses PIN (Fase B — undangan privat ber-PIN).
//
// Model Whizz: tautan per-tamu yang dibagikan pemilik berisi parameter
// ?to=Nama&k=<key>. key adalah HMAC atas ID undangan — tidak bisa ditebak,
// dan tautan dengan key valid melewati gerbang PIN (tamu yang memang
// diundang tidak direpotkan), sedangkan tautan umum (tanpa key) harus
// memasukkan PIN. Token cookie "sudah lolos PIN" juga HMAC agar tidak bisa
// dipalsukan dari sisi klien.
// ---------------------------------------------------------------------------
const GUEST_SECRET =
  process.env.GUEST_KEY_SECRET ??
  process.env.SESSION_SECRET ??
  "undangan-demo-guest-secret-ganti-di-produksi";

function hmac(value: string): string {
  return crypto.createHmac("sha256", GUEST_SECRET).update(value).digest("base64url");
}

/** Kunci tautan per-tamu (parameter &k=). Stabil per undangan. */
export function guestKey(invitationId: string): string {
  return hmac("guest:" + invitationId).slice(0, 22);
}

export function isValidGuestKey(invitationId: string, key: string | null | undefined): boolean {
  if (!key) return false;
  const expected = guestKey(invitationId);
  const a = Buffer.from(key);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Nilai cookie penanda tamu sudah memasukkan PIN yang benar. */
export function pinAccessToken(invitationId: string): string {
  return hmac("pinok:" + invitationId);
}

export function pinCookieName(invitationId: string): string {
  return `pinok_${invitationId}`;
}

export function hasPinAccess(invitationId: string, token: string | undefined): boolean {
  if (!token) return false;
  const expected = pinAccessToken(invitationId);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
