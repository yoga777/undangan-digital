import crypto from "crypto";

// ---------------------------------------------------------------------------
// Integrasi Midtrans (Snap) — aktif hanya bila MIDTRANS_SERVER_KEY terisi.
// Tanpa key, aplikasi memakai mode DEMO (simulasi) yang tetap memanggil
// activateOrder() yang sama. Lihat app/api/payments/webhook/route.ts.
// Environment DITURUNKAN DARI PREFIX SERVER KEY (prefix selalu menang):
//   - "SB-Mid-server-…"  → sandbox  (dashboard.sandbox.midtrans.com)
//   - "Mid-server-…"     → produksi (dashboard.midtrans.com)
// MIDTRANS_IS_PRODUCTION hanya fallback bila prefix tidak dikenali.
// Alasannya: 401 dari Snap hampir selalu berarti endpoint tidak cocok
// dengan environment kunci (kunci sandbox dikirim ke endpoint produksi
// atau sebaliknya) — deteksi dari prefix meniadakan kelas salah-konfigurasi
// itu tanpa bergantung pada env terpisah yang bisa lupa diatur.
// ---------------------------------------------------------------------------

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

// "sandbox" | "production" dari prefix MIDTRANS_SERVER_KEY; env
// MIDTRANS_IS_PRODUCTION hanya dipakai bila prefix tidak dikenali.
export function midtransEnvironment(): "sandbox" | "production" {
  const key = process.env.MIDTRANS_SERVER_KEY ?? "";
  if (key.startsWith("SB-")) return "sandbox";
  if (key.startsWith("Mid-server-")) return "production";
  return process.env.MIDTRANS_IS_PRODUCTION === "true" ? "production" : "sandbox";
}

export function isMidtransProduction(): boolean {
  return midtransEnvironment() === "production";
}

export function midtransSnapBase(): string {
  return isMidtransProduction()
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
}

// URL snap.js untuk pembayaran via POPUP (bukan redirect vtweb). Host-nya
// mengikuti environment yang sama dengan endpoint API (deteksi prefix key).
export function midtransSnapJsUrl(): string {
  return `${midtransSnapBase()}/snap/snap.js`;
}

// Client Key dibaca di server lalu diteruskan ke komponen klien sebagai
// atribut data-client-key pada script snap.js. MIDTRANS_CLIENT_KEY didahulukan;
// NEXT_PUBLIC_MIDTRANS_CLIENT_KEY menjadi cadangan (nilai yang sama).
export function midtransClientKey(): string {
  return (
    process.env.MIDTRANS_CLIENT_KEY ??
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ??
    ""
  );
}

export async function createSnapTransaction(params: {
  orderId: string; // order_number kita
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  // Origin publik aplikasi dari request pemanggil (lib/origin.ts), agar
  // callback selesai tidak menunjuk localhost di produksi.
  origin: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum diatur");
  const auth = Buffer.from(serverKey + ":").toString("base64");
  const appUrl = params.origin.replace(/\/+$/, "");
  // URL dihitung saat pemanggilan (bukan konstanta modul) agar env —
  // termasuk environment hasil deteksi prefix kunci — selalu dibaca segar.
  const snapUrl = `${midtransSnapBase()}/snap/v1/transactions`;
  const res = await fetch(snapUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderId,
        gross_amount: params.grossAmount,
      },
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail,
      },
      callbacks: { finish: `${appUrl}/dashboard` },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 401) {
      throw new Error(
        `Midtrans Snap gagal (401): ${text} — Midtrans menolak kunci (401 Unauthorized): ` +
          `periksa MIDTRANS_SERVER_KEY di Vercel — pastikan itu Server Key (bukan Client Key) ` +
          `dan salin ulang dari dashboard Midtrans yang sesuai (sandbox: dashboard.sandbox.midtrans.com, ` +
          `produksi: dashboard.midtrans.com). Environment kini dideteksi otomatis dari prefix kunci ` +
          `(SB-… = sandbox, Mid-server-… = produksi), jadi 401 biasanya berarti kuncinya sendiri salah tempel.`
      );
    }
    throw new Error(`Midtrans Snap gagal (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { token: string; redirect_url: string };
  return { token: data.token, redirectUrl: data.redirect_url };
}

// Verifikasi signature webhook Midtrans:
// signature_key = sha512(order_id + status_code + gross_amount + secret)
// Dashboard Midtrans kini memisahkan kunci: notifikasi HTTP ditandatangani
// dengan Signature Secret Key (MIDTRANS_SIGNATURE_SECRET_KEY), sedangkan
// Server Key (MIDTRANS_SERVER_KEY) dipakai membuat transaksi Snap.
// Sesuai panduan rotasi Midtrans, signature diterima bila cocok dengan
// SALAH SATU dari kedua kunci itu (masa transisi antar keduanya).
export function verifyMidtransSignature(payload: {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}): boolean {
  const candidates = [
    process.env.MIDTRANS_SIGNATURE_SECRET_KEY,
    process.env.MIDTRANS_SERVER_KEY,
  ].filter((k): k is string => Boolean(k));
  if (candidates.length === 0) return false;
  const b = Buffer.from(payload.signature_key ?? "");
  return candidates.some((secret) => {
    const raw = payload.order_id + payload.status_code + payload.gross_amount + secret;
    const expected = crypto.createHash("sha512").update(raw).digest("hex");
    const a = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}
