import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requestOrigin } from "@/lib/origin";

// Memulai alur OAuth 2.0 Google.
// Bila GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET belum diisi, tampilkan
// halaman pemberitahuan yang ramah (BUKAN error 500 / jalan buntu).
export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Login Google Belum Dikonfigurasi — UndanganKita</title></head>
<body style="margin:0;font-family:system-ui,sans-serif;background:#FAF7F2;color:#2B2622;">
  <main style="max-width:28rem;margin:0 auto;padding:3.5rem 1rem;text-align:center;">
    <img src="/logo.svg" alt="Logo UndanganKita" width="52" height="46"/>
    <h1 style="font-family:Georgia,serif;font-weight:600;">Login Google Belum Dikonfigurasi</h1>
    <p style="color:#57534E;font-size:.925rem;line-height:1.6;">Maaf, fitur masuk dengan Google belum aktif di situs ini karena admin belum memasang kunci Google OAuth (<code>GOOGLE_CLIENT_ID</code> / <code>GOOGLE_CLIENT_SECRET</code>). Silakan masuk dengan email &amp; password seperti biasa — akunmu tetap aman.</p>
    <p><a href="/login" style="display:inline-block;background:#B08D57;color:#fff;padding:.75rem 1.5rem;border-radius:999px;text-decoration:none;font-weight:600;font-size:.875rem;">Kembali ke Halaman Masuk</a></p>
  </main>
</body></html>`;
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const state = crypto.randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("google_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 menit
  });
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${requestOrigin(req)}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
