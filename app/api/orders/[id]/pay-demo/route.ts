import { NextResponse } from "next/server";
import { activateOrder } from "@/lib/activate";
import { getCurrentUser } from "@/lib/auth";
import { paymentMode } from "@/lib/paymentMode";
import { readDB } from "@/lib/store";

// POST /api/orders/[id]/pay-demo
// SIMULASI pembayaran, hanya aktif di mode demo (paymentMode() === "demo").
// Berlabel jelas di UI sebagai "DEMO / SANDBOX-SIMULASI". Memanggil
// activateOrder() yang SAMA dengan jalur webhook Midtrans terverifikasi.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const mode = paymentMode();
  if (mode !== "demo") {
    return NextResponse.json(
      { error: `Mode demo nonaktif: pembayaran saat ini memakai mode ${mode}.` },
      { status: 400 }
    );
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id } = await params;
  const db = await readDB();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  if (order.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Order ini bukan milik Anda." }, { status: 403 });
  }
  if (order.status === "paid") {
    return NextResponse.json({ ok: true, alreadyPaid: true });
  }
  if (new Date(order.expiredAt) < new Date()) {
    return NextResponse.json({ error: "Invoice sudah kedaluwarsa." }, { status: 400 });
  }
  const { invitationId } = await activateOrder(order.id);
  return NextResponse.json({ ok: true, invitationId, simulated: true });
}
