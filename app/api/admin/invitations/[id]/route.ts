import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/admin/invitations/[id]
// Body: { action: "suspend" | "activate" | "extend30" | "publish" |
//         "unpublish" | "delete" } — hanya admin.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });

  const now = new Date();
  if (body.action === "suspend") {
    inv.status = "suspended";
  } else if (body.action === "activate") {
    inv.status = "active";
    if (!inv.startedAt) inv.startedAt = now.toISOString();
    if (!inv.expiredAt || new Date(inv.expiredAt) < now) {
      const exp = new Date(now);
      exp.setDate(exp.getDate() + 30);
      inv.expiredAt = exp.toISOString();
    }
  } else if (body.action === "extend30") {
    const prev = inv.expiredAt;
    const base = inv.expiredAt && new Date(inv.expiredAt) > now ? new Date(inv.expiredAt) : now;
    const next = new Date(base);
    next.setDate(next.getDate() + 30);
    inv.expiredAt = next.toISOString();
    if (inv.status === "expired" || inv.status === "suspended") inv.status = "active";
    db.extensions.push({
      id: "ext-admin-" + Math.random().toString(36).slice(2, 10),
      invitationId: inv.id,
      orderId: "",
      previousExpiredAt: prev,
      newExpiredAt: inv.expiredAt,
      durationDays: 30,
      createdAt: now.toISOString(),
    });
  } else if (body.action === "publish") {
    inv.published = true;
  } else if (body.action === "unpublish") {
    inv.published = false;
  } else if (body.action === "delete") {
    const slug = inv.slug;
    db.invitations = db.invitations.filter((i) => i.id !== inv.id);
    db.rsvps = db.rsvps.filter((r) => r.invitationId !== inv.id);
    db.guestbooks = db.guestbooks.filter((g) => g.invitationId !== inv.id);
    db.extensions = db.extensions.filter((e) => e.invitationId !== inv.id);
    logActivity(db, user.id, "delete", "invitations", inv.id,
      `Admin menghapus undangan ${slug}`);
    await writeDB(db);
    return NextResponse.json({ ok: true, deleted: true });
  } else {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }
  inv.updatedAt = now.toISOString();
  logActivity(db, user.id, String(body.action), "invitations", inv.id,
    `Admin ${body.action} undangan ${inv.slug}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, status: inv.status, expiredAt: inv.expiredAt });
}
