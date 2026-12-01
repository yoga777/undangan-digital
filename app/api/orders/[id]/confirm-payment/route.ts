import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/orders/[id]/confirm-payment
// Mode QRIS manual: pembeli menekan "Saya Sudah Bayar" setelah mentransfer
// nominal persis via kode QR statis. Ini HANYA mengubah status order menjadi
// "awaiting_confirmation" — undangan TIDAK aktif di sini. Aktivasi terjadi
// hanya setelah admin memeriksa mutasi dan menekan "Tandai Lunas" di
// dashboard admin (yang memanggil activateOrder()).
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id } = await params;
  const db = await readDB();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  if (order.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Order ini bukan milik Anda." }, { status: 403 });
  }
  const payment = db.payments.find((p) => p.orderId === order.id);
  if (payment?.paymentGateway !== "qris-manual") {
    return NextResponse.json(
      { error: "Order ini bukan pembayaran QRIS manual." },
      { status: 400 }
    );
  }
  if (order.status === "paid") {
    return NextResponse.json({ ok: true, alreadyPaid: true, status: order.status });
  }
  if (order.status === "awaiting_confirmation") {
    return NextResponse.json({ ok: true, alreadyConfirmed: true, status: order.status });
  }
  if (order.status !== "pending") {
    return NextResponse.json(
      { error: `Order berstatus ${order.status} tidak bisa dikonfirmasi pembayarannya.` },
      { status: 400 }
    );
  }
  order.status = "awaiting_confirmation";
  logActivity(db, user.id, "confirm_payment_qris", "orders", order.id,
    `Pembeli menyatakan sudah membayar order ${order.orderNumber} via QRIS manual; menunggu konfirmasi admin`);
  await writeDB(db);
  return NextResponse.json({ ok: true, status: order.status });
}
