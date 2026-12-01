import crypto from "crypto";

// ---------------------------------------------------------------------------
// Integrasi Midtrans (Snap) — aktif hanya bila MIDTRANS_SERVER_KEY terisi.
// Tanpa key, aplikasi memakai mode DEMO (simulasi) yang tetap memanggil
// activateOrder() yang sama. Lihat app/api/payments/webhook/route.ts.
// Environment: sandbox secara bawaan; produksi (uang asli) hanya bila
// MIDTRANS_IS_PRODUCTION="true" DAN server key-nya kunci produksi.
// ---------------------------------------------------------------------------

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

export function isMidtransProduction(): boolean {
  return process.env.MIDTRANS_IS_PRODUCTION === "true";
}

export function midtransSnapBase(): string {
  return isMidtransProduction()
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
}

const SNAP_URL = `${midtransSnapBase()}/snap/v1/transactions`;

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
  const res = await fetch(SNAP_URL, {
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
    throw new Error(`Midtrans Snap gagal (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { token: string; redirect_url: string };
  return { token: data.token, redirectUrl: data.redirect_url };
}

// Verifikasi signature webhook Midtrans:
// signature_key = sha512(order_id + status_code + gross_amount + server_key)
export function verifyMidtransSignature(payload: {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;
  const raw = payload.order_id + payload.status_code + payload.gross_amount + serverKey;
  const expected = crypto.createHash("sha512").update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(payload.signature_key ?? "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
