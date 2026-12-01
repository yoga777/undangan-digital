import { NextResponse } from "next/server";
import { activateOrder } from "@/lib/activate";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/payments/webhook — notifikasi Midtrans.
// WAJIB verifikasi signature (PRD §3.4 & §6.1): aktivasi TIDAK PERNAH
// berdasarkan redirect browser, hanya webhook terverifikasi ini.
export async function POST(req: Request) {
  const payload = await req.json().catch(() => null);
  if (!payload?.order_id) {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  if (!verifyMidtransSignature(payload)) {
    return NextResponse.json({ error: "Signature tidak valid" }, { status: 403 });
  }

  const db = await readDB();
  const order = db.orders.find((o) => o.orderNumber === payload.order_id);
  if (!order) {
    // Signature VALID tapi order tidak dikenal: ini pola "Test notification
    // URL" dari dashboard Midtrans (order_id uji) atau notifikasi untuk
    // sistem lain pada akun merchant yang sama. Midtrans menganggap non-200
    // sebagai kegagalan dan akan terus mengulang pengiriman, jadi balas 200
    // dan abaikan — aktivasi tetap mustahil tanpa order yang dikenal.
    logActivity(db, null, "webhook_ignored", "payments", null,
      `Notifikasi Midtrans untuk order tak dikenal diabaikan: ${payload.order_id}`);
    await writeDB(db);
    return NextResponse.json({ ok: true, ignored: true });
  }

  const payment = db.payments.find((p) => p.orderId === order.id);
  if (payment) {
    payment.paymentResponse = payload;
    payment.externalReference = payload.transaction_id ?? payment.externalReference;
    payment.paymentMethod = payload.payment_type ?? payment.paymentMethod;
  }
  logActivity(db, null, "webhook", "payments", order.id,
    `Midtrans ${payload.transaction_status} untuk ${payload.order_id}`);
  await writeDB(db);

  const settled =
    payload.transaction_status === "settlement" ||
    (payload.transaction_status === "capture" && payload.fraud_status === "accept");

  if (settled) {
    await activateOrder(order.id); // idempoten
    return NextResponse.json({ ok: true, activated: true });
  }

  if (["expire", "cancel", "deny"].includes(payload.transaction_status)) {
    const db2 = await readDB();
    const o = db2.orders.find((x) => x.id === order.id);
    if (o && o.status === "pending") {
      o.status = payload.transaction_status === "expire" ? "expired" : "failed";
      await writeDB(db2);
    }
  }
  return NextResponse.json({ ok: true, activated: false });
}
