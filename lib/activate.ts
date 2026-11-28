import { uid } from "./auth";
import {
  effectiveStatus,
  emptyInvitationContent,
  logActivity,
  readDB,
  slugify,
  writeDB,
} from "./store";
import type { Invitation, Order } from "./types";

// ---------------------------------------------------------------------------
// FUNGSI AKTIVASI TUNGGAL.
// Dipanggil oleh: (1) webhook Midtrans terverifikasi, dan (2) simulasi
// pembayaran mode demo. Idempoten: order yang sudah punya activatedAt tidak
// akan mengaktifkan undangan dua kali (Business Rule #13 PRD).
// ---------------------------------------------------------------------------
export async function activateOrder(orderId: string): Promise<{ order: Order; invitationId: string | null }> {
  const db = await readDB();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Order tidak ditemukan");

  if (order.activatedAt) {
    // Sudah pernah diaktivasi — kembalikan undangan terkait tanpa membuat baru.
    const existing =
      db.invitations.find((i) => i.orderItemId === order.items[0]?.id) ??
      db.invitations.find((i) => i.id === order.items[0]?.invitationId) ??
      null;
    return { order, invitationId: existing?.id ?? null };
  }

  const now = new Date();
  order.status = "paid";
  order.paidAt = order.paidAt ?? now.toISOString();
  order.activatedAt = now.toISOString();

  const payment = db.payments.find((p) => p.orderId === order.id && p.status !== "paid");
  if (payment) {
    payment.status = "paid";
    payment.paidAt = now.toISOString();
  }

  let invitationId: string | null = null;

  for (const item of order.items) {
    if (item.kind === "activation" && item.invitationId) {
      // --- Aktivasi DRAFT GRATIS (Fase A: coba dulu, bayar belakangan) ---
      // Draft yang sudah dibuat & diedit user diaktifkan di tempat: konten,
      // desain, dan slug dipertahankan; masa aktif dihitung dari pembayaran.
      const inv = db.invitations.find((i) => i.id === item.invitationId);
      if (!inv) continue;
      if (inv.status === "draft") {
        const expired = new Date(now);
        expired.setDate(expired.getDate() + item.durationDays);
        inv.status = "active";
        inv.startedAt = now.toISOString();
        inv.expiredAt = expired.toISOString();
        inv.orderItemId = item.id;
        inv.updatedAt = now.toISOString();
        logActivity(db, order.userId, "activation", "invitations", inv.id,
          `Draft gratis diaktifkan via order ${order.orderNumber}, aktif s.d. ${inv.expiredAt}`);
      }
      invitationId = inv.id;
    } else if (item.kind === "extension" && item.invitationId) {
      // --- Perpanjangan (Flow 4.4 PRD) ---
      const inv = db.invitations.find((i) => i.id === item.invitationId);
      if (!inv) continue;
      const previousExpiredAt = inv.expiredAt;
      const stillActive =
        effectiveStatus(inv) === "active" && inv.expiredAt && new Date(inv.expiredAt) > now;
      const base = stillActive ? new Date(inv.expiredAt as string) : now;
      const newExpired = new Date(base);
      newExpired.setDate(newExpired.getDate() + item.durationDays);
      inv.expiredAt = newExpired.toISOString();
      inv.status = "active";
      inv.updatedAt = now.toISOString();
      db.extensions.push({
        id: uid("ext-"),
        invitationId: inv.id,
        orderId: order.id,
        previousExpiredAt,
        newExpiredAt: inv.expiredAt,
        durationDays: item.durationDays,
        createdAt: now.toISOString(),
      });
      logActivity(db, order.userId, "extension", "invitations", inv.id,
        `Perpanjangan ${item.durationDays} hari via order ${order.orderNumber}`);
      invitationId = inv.id;
    } else {
      // --- Pembelian baru: buat SATU undangan ---
      const template = db.templates.find((t) => t.id === item.templateId);
      const user = db.users.find((u) => u.id === order.userId);
      const baseName = user ? user.name.split(" ")[0] : "mempelai";
      let slug = slugify(`undangan-${baseName}-${order.orderNumber.slice(-4)}`);
      if (db.invitations.some((i) => i.slug === slug)) slug = slug + "-" + uid("").slice(0, 4);

      const expired = new Date(now);
      expired.setDate(expired.getDate() + item.durationDays);

      const inv: Invitation = {
        id: uid("inv-"),
        userId: order.userId,
        templateId: item.templateId as string,
        orderItemId: item.id,
        name: `Undangan ${user?.name ?? ""}`.trim(),
        slug,
        status: "active",
        published: false,
        startedAt: now.toISOString(),
        expiredAt: expired.toISOString(),
        pin: null,
        thankYouEnabled: false,
        thankYouMessage: "",
        thankYouPhoto: "",
        content: emptyInvitationContent(),
        design: {
          primaryColor: template?.config.primaryColor ?? "#B08D57",
          displayFont: template?.config.displayFont ?? "Playfair Display",
          language: "id",
        },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      db.invitations.push(inv);
      logActivity(db, order.userId, "activation", "invitations", inv.id,
        `Undangan diaktifkan dari order ${order.orderNumber}, aktif s.d. ${inv.expiredAt}`);
      invitationId = inv.id;
    }
  }

  await writeDB(db);
  return { order, invitationId };
}
