import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { paymentMode } from "@/lib/paymentMode";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/orders/[id]/confirm-payment
// Mode QRIS manual: pembeli menekan "Saya Sudah Bayar" setelah mentransfer
// nominal persis via kode QR statis, WAJIB melampirkan bukti transfer
// (body JSON { proofImage: "data:image/...;base64,..." } — gambar yang
// sudah diperkecil di sisi klien). Ini HANYA mengubah status order menjadi
// "awaiting_confirmation" dan menyimpan bukti di record pembayaran —
// undangan TIDAK aktif di sini. Aktivasi terjadi hanya setelah admin
// memeriksa bukti/mutasi dan menekan "Tandai Lunas" di dashboard admin
// (yang memanggil activateOrder()).
const MAX_PROOF_CHARS = 600 * 1024; // ~600KB untuk string data URL-nya

export async function POST(
  req: Request,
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
  // Diterima bila order memang dibuat sebagai qris-manual ATAU mode aktif
  // saat ini adalah "qris" — di mode qris semua order tertunda dibayar via
  // kode QR statis yang sama, termasuk order yang dibuat sebelum mode
  // diganti (gateway-nya masih tercatat midtrans/demo).
  if (payment?.paymentGateway !== "qris-manual" && paymentMode() !== "qris") {
    return NextResponse.json(
      { error: "Order ini bukan pembayaran QRIS manual." },
      { status: 400 }
    );
  }
  // Samakan label metode di record pembayaran agar daftar transaksi admin
  // jelas menunjukkan pembayaran ini dikonfirmasi lewat jalur QRIS.
  if (payment && payment.paymentMethod !== "qris") {
    payment.paymentMethod = "qris";
  }
  if (order.status === "paid") {
    // Sudah lunas — bukti tambahan diabaikan, tidak ada perubahan.
    return NextResponse.json({ ok: true, alreadyPaid: true, status: order.status });
  }
  // Bukti transfer WAJIB untuk konfirmasi baru maupun penggantian bukti.
  const body = await req.json().catch(() => ({}));
  const proofImage = typeof body?.proofImage === "string" ? body.proofImage : "";
  if (!proofImage) {
    return NextResponse.json(
      { error: "Bukti pembayaran wajib diunggah." },
      { status: 400 }
    );
  }
  if (!proofImage.startsWith("data:image/")) {
    return NextResponse.json(
      { error: "Bukti pembayaran harus berupa gambar." },
      { status: 400 }
    );
  }
  if (proofImage.length > MAX_PROOF_CHARS) {
    return NextResponse.json(
      { error: "Ukuran bukti pembayaran terlalu besar. Gunakan gambar yang lebih kecil." },
      { status: 400 }
    );
  }
  if (order.status === "awaiting_confirmation") {
    // Masih menunggu verifikasi admin: izinkan pembeli MENGGANTI bukti
    // (mis. unggahan pertama buram/salah) tanpa mengubah status.
    if (payment) {
      payment.proofImage = proofImage;
      payment.proofUploadedAt = new Date().toISOString();
    }
    logActivity(db, user.id, "replace_payment_proof", "orders", order.id,
      `Pembeli mengganti bukti pembayaran order ${order.orderNumber} (QRIS manual)`);
    await writeDB(db);
    return NextResponse.json({ ok: true, proofUpdated: true, status: order.status });
  }
  if (order.status !== "pending") {
    return NextResponse.json(
      { error: `Order berstatus ${order.status} tidak bisa dikonfirmasi pembayarannya.` },
      { status: 400 }
    );
  }
  order.status = "awaiting_confirmation";
  if (payment) {
    payment.proofImage = proofImage;
    payment.proofUploadedAt = new Date().toISOString();
  }
  logActivity(db, user.id, "confirm_payment_qris", "orders", order.id,
    `Pembeli menyatakan sudah membayar order ${order.orderNumber} via QRIS manual + bukti transfer; menunggu konfirmasi admin`);
  await writeDB(db);
  return NextResponse.json({ ok: true, status: order.status });
}
