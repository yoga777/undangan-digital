import { NextResponse } from "next/server";
import { activateOrder } from "@/lib/activate";
import { requireAdmin } from "@/lib/admin";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/admin/orders/[id] — verifikasi manual & pengelolaan transaksi.
// Body: { action: "markPaid" | "cancel" | "refund" }
//
// "markPaid" TIDAK sekadar mengganti status: ia memanggil activateOrder(),
// fungsi aktivasi yang sama persis dengan webhook/demo payment — idempoten,
// membuat undangan baru atau memperpanjang undangan persis seperti
// pembayaran sungguhan (Business Rule PRD).
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const db = await readDB();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });

  if (body.action === "markPaid") {
    if (order.status === "paid") {
      return NextResponse.json({ ok: true, alreadyPaid: true, status: order.status });
    }
    if (order.status !== "pending" && order.status !== "awaiting_confirmation" && order.status !== "failed" && order.status !== "expired") {
      return NextResponse.json(
        { error: `Transaksi berstatus ${order.status} tidak bisa ditandai lunas.` },
        { status: 400 }
      );
    }
    // Aktivasi lewat jalur resmi (fungsi ini me-load & menyimpan DB sendiri).
    const result = await activateOrder(order.id);
    const db2 = await readDB();
    logActivity(db2, admin.id, "mark_paid", "orders", order.id,
      `Admin memverifikasi manual order ${order.orderNumber} sebagai LUNAS; aktivasi undangan ${result.invitationId ?? "-"}`);
    await writeDB(db2);
    return NextResponse.json({ ok: true, status: "paid", invitationId: result.invitationId });
  }

  if (body.action === "cancel") {
    if (order.status !== "pending") {
      return NextResponse.json(
        { error: `Hanya transaksi pending yang bisa dibatalkan (status sekarang: ${order.status}).` },
        { status: 400 }
      );
    }
    order.status = "cancelled";
    logActivity(db, admin.id, "cancel_order", "orders", order.id,
      `Admin membatalkan order ${order.orderNumber}`);
    await writeDB(db);
    return NextResponse.json({ ok: true, status: order.status });
  }

  if (body.action === "refund") {
    if (order.status !== "paid") {
      return NextResponse.json(
        { error: `Hanya transaksi lunas yang bisa di-refund (status sekarang: ${order.status}).` },
        { status: 400 }
      );
    }
    order.status = "refunded";
    const payment = db.payments.find((p) => p.orderId === order.id && p.status === "paid");
    if (payment) payment.status = "failed";
    logActivity(db, admin.id, "refund_order", "orders", order.id,
      `Admin menandai order ${order.orderNumber} sebagai REFUND`);
    await writeDB(db);
    return NextResponse.json({ ok: true, status: order.status });
  }

  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
