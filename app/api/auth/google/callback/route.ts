import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSession, uid } from "@/lib/auth";
import { requestOrigin } from "@/lib/origin";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { User } from "@/lib/types";

// Callback OAuth Google: tukar code -> token -> userinfo ->
// find-or-create user berdasarkan email (otomatis terverifikasi,
// role "user") -> buat sesi yang sama seperti login password.
export async function GET(req: Request) {
  const base = requestOrigin(req);
  const fail = (msg: string) =>
    NextResponse.redirect(`${base}/login?error=${encodeURIComponent(msg)}`);
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return fail("Login Google belum dikonfigurasi.");
  }
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("google_oauth_state")?.value;
  cookieStore.delete("google_oauth_state");
  if (!code || !state || !expectedState || state !== expectedState) {
    return fail("Sesi login Google tidak valid. Coba lagi ya.");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${base}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("Gagal menukar kode login Google.");
    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return fail("Token Google tidak diterima.");

    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) return fail("Gagal membaca profil Google.");
    const info = (await infoRes.json()) as {
      email?: string;
      name?: string;
      email_verified?: boolean;
    };
    const email = String(info.email ?? "").trim().toLowerCase();
    if (!email) return fail("Akun Google tidak memiliki email.");

    const db = await readDB();
    let user = db.users.find((u) => u.email === email);
    if (!user) {
      user = {
        id: uid("user-"),
        name: info.name || email.split("@")[0],
        email,
        phone: "",
        // Akun Google tidak memakai password lokal; hash acak yang
        // tidak diketahui siapa pun agar field tetap terisi aman.
        passwordHash: "",
        role: "user",
        status: "active",
        emailVerified: true, // akun Google otomatis terverifikasi
        verifyToken: null,
        verifyTokenExpiresAt: null,
        createdAt: new Date().toISOString(),
      } as User;
      db.users.push(user);
      logActivity(db, user.id, "register_google", "users", user.id, `Daftar via Google: ${email}`);
    } else if (!user.emailVerified) {
      user.emailVerified = true;
      user.verifyToken = null;
      user.verifyTokenExpiresAt = null;
      logActivity(db, user.id, "verify_email_google", "users", user.id, `Email terverifikasi via Google: ${email}`);
    }
    await writeDB(db);
    await createSession(user.id);
    return NextResponse.redirect(`${base}${user.role === "admin" ? "/admin" : "/dashboard"}`);
  } catch (e) {
    console.error("Google OAuth callback error:", e);
    return fail("Terjadi kesalahan saat login Google.");
  }
}
