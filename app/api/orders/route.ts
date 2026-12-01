import { NextResponse } from "next/server";
import { getCurrentUser, uid } from "@/lib/auth";
import { createSnapTransaction, isMidtransConfigured } from "@/lib/midtrans";
import { paymentMode } from "@/lib/paymentMode";
import { getCarriedDraft } from "@/lib/draftCarry";
import { requestOrigin } from "@/lib/origin";
import { effectiveStatus, logActivity, readDB, writeDB } from "@/lib/store";
import type { Order, Payment } from "@/lib/types";

// POST /api/orders — buat order pembelian baru, perpanjangan, ATAU aktivasi
// draft gratis (Fase A). Body: { packageId, templateId?, invitationId?, mode? }
// mode "activation" + invitationId = aktifkan draft; invitationId tanpa mode
// = perpanjangan (perilaku lama); tanpa invitationId = pembelian baru.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const packageId = String(body.packageId ?? "");
  const templateId = body.templateId ? String(body.templateId) : null;
  const invitationId = body.invitationId ? String(body.invitationId) : null;
  const mode = body.mode ? String(body.mode) : null;

  const db = await readDB();
  const pkg = db.packages.find((p) => p.id === packageId && p.status === "active");
  if (!pkg) return NextResponse.json({ error: "Paket tidak ditemukan / tidak aktif." }, { status: 400 });

  let kind: "new" | "extension" | "activation" = "new";
  let itemTemplateId = templateId;
  if (invitationId) {
    let inv = db.invitations.find((i) => i.id === invitationId);
    if (!inv) {
      // Self-healing beda instance untuk checkout aktivasi draft: ambil
      // draft dari cookie draft_carry (sudah terverifikasi id + pemilik)
      // dan masukkan ke DB instance ini sebelum order dibuat.
      const carried = await getCarriedDraft(invitationId, user.id);
      if (carried) {
        db.invitations.unshift(carried);
        logActivity(db, user.id, "self_heal_draft", "invitations", carried.id,
          "Draft dimasukkan dari cookie draft_carry saat checkout (beda instance)");
        inv = carried;
      }
    }
    if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    if (inv.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 });
    }
    if (mode === "activation") {
      if (effectiveStatus(inv) !== "draft") {
        return NextResponse.json(
          { error: "Hanya draft gratis yang dapat diaktifkan lewat jalur ini." },
          { status: 400 }
        );
      }
      kind = "activation";
      itemTemplateId = inv.templateId;
    } else {
      kind = "extension";
    }
  } else {
    const tpl = db.templates.find((t) => t.id === templateId && t.status === "published");
    if (!tpl) return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 400 });
  }

  const now = new Date();
  const orderNumber =
    "INV-" + now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0") + "-" + uid("").slice(0, 6).toUpperCase();
  const itemId = uid("item-");
  const order: Order = {
    id: uid("ord-"),
    userId: user.id,
    orderNumber,
    subtotal: pkg.price,
    total: pkg.price,
    status: "pending",
    expiredAt: new Date(now.getTime() + 24 * 3600 * 1000).toISOString(), // invoice berlaku 24 jam
    paidAt: null,
    activatedAt: null,
    createdAt: now.toISOString(),
    items: [
      {
        id: itemId,
        orderId: "",
        templateId: kind === "extension" ? null : itemTemplateId,
        packageId: pkg.id,
        price: pkg.price,
        durationDays: pkg.durationDays,
        kind,
        invitationId: kind === "new" ? null : invitationId,
      },
    ],
  };
  order.items[0].orderId = order.id;

  // Mode pembayaran aktif (lib/paymentMode.ts): PAYMENT_MODE env menang;
  // "qris" = manual via kode QR statis — order ditandai "qris-manual" dan
  // TIDAK ada transaksi Snap yang dibuat sama sekali di mode ini.
  const payMode = paymentMode();
  const payment: Payment = {
    id: uid("pay-"),
    orderId: order.id,
    paymentMethod: payMode === "qris" ? "qris" : "",
    paymentGateway: payMode === "qris" ? "qris-manual" : payMode === "midtrans" ? "midtrans" : "demo",
    externalReference: null,
    snapToken: null,
    snapRedirectUrl: null,
    amount: pkg.price,
    status: "pending",
    paidAt: null,
    paymentResponse: null,
    createdAt: now.toISOString(),
  };

  // Bila mode Midtrans aktif DAN terkonfigurasi, buat transaksi Snap sungguhan
  // (sandbox/produksi dideteksi otomatis dari prefix MIDTRANS_SERVER_KEY, lihat lib/midtrans.ts).
  // Mode "qris" melewati blok ini sepenuhnya — Snap tidak disentuh.
  let snapRedirectUrl: string | null = null;
  if (payMode === "midtrans" && isMidtransConfigured()) {
    try {
      const snap = await createSnapTransaction({
        orderId: order.orderNumber,
        grossAmount: pkg.price,
        customerName: user.name,
        customerEmail: user.email,
        origin: requestOrigin(req),
      });
      payment.externalReference = snap.token;
      // Token + URL disimpan di record agar halaman pembayaran bisa membuka
      // popup Snap.js (snapToken) dan punya tautan cadangan (snapRedirectUrl)
      // bila snap.js gagal dimuat di browser pengguna.
      payment.snapToken = snap.token;
      payment.snapRedirectUrl = snap.redirectUrl;
      payment.paymentResponse = { snap_token: snap.token };
      snapRedirectUrl = snap.redirectUrl;
    } catch (e) {
      return NextResponse.json(
        { error: "Gagal membuat transaksi Midtrans: " + (e as Error).message },
        { status: 502 }
      );
    }
  }

  db.orders.unshift(order);
  db.payments.unshift(payment);
  logActivity(db, user.id, "create_order", "orders", order.id,
    `Order ${orderNumber} (${kind}) total ${pkg.price}`);
  await writeDB(db);

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    orderNumber,
    snapRedirectUrl,
    demoMode: payMode === "demo",
    paymentMode: payMode,
  });
}
