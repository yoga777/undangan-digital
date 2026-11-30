// ---------------------------------------------------------------------------
// Pengiriman email verifikasi.
//
// TITIK INTEGRASI EMAIL ASLI: fungsi sendVerificationEmail() di file ini.
// - Bila env RESEND_API_KEY terisi -> email dikirim sungguhan lewat API
//   Resend (https://resend.com) dengan pengirim RESEND_FROM (default
//   "UndanganKita <onboarding@resend.dev>" untuk pengujian).
// - Bila tidak ada kunci email (mode demo lokal / Vercel demo), email TIDAK
//   dikirim: tautan verifikasi dicatat di log server dan DIKEMBALIKAN ke
//   pemanggil agar dapat ditampilkan di UI dengan label jelas
//   "mode demo" — supaya alur verifikasi tetap bisa diuji end-to-end.
// Untuk provider lain (SMTP/SendGrid/dll), ganti isi fungsi ini saja;
// pemanggilnya tidak berubah.
//
// TAUTAN dibangun oleh PEMANGGIL dari origin request yang masuk
// (lib/origin.ts -> requestOrigin), lalu diteruskan ke fungsi ini. File
// ini tidak lagi menebak base URL sendiri (dulu fallback localhost dari
// APP_URL membuat tautan verifikasi rusak di domain live).
// ---------------------------------------------------------------------------

export function verificationUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
}

export interface SendVerificationResult {
  mode: "resend" | "demo";
  link: string;
}

export async function sendVerificationEmail(
  email: string,
  name: string,
  link: string
): Promise<SendVerificationResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "UndanganKita <onboarding@resend.dev>",
          to: [email],
          subject: "Verifikasi email akun UndanganKita kamu",
          html: `<p>Halo ${name},</p><p>Terima kasih sudah mendaftar di UndanganKita. Klik tautan berikut untuk memverifikasi email kamu (berlaku 24 jam):</p><p><a href="${link}">${link}</a></p><p>Kalau kamu tidak merasa mendaftar, abaikan email ini.</p>`,
          text: `Halo ${name},\n\nVerifikasi email UndanganKita kamu lewat tautan ini (berlaku 24 jam):\n${link}\n\nKalau kamu tidak merasa mendaftar, abaikan email ini.`,
        }),
      });
      if (res.ok) return { mode: "resend", link };
      console.error("Resend gagal mengirim email verifikasi:", res.status, await res.text());
    } catch (e) {
      console.error("Resend error:", e);
    }
    // Jatuh ke mode demo agar user tidak terkunci hanya karena email gagal.
  }
  console.log(`[DEMO MAIL] Verifikasi untuk ${email}: ${link}`);
  return { mode: "demo", link };
}
