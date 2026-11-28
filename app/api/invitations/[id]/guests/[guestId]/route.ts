import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";

// Fase C — Aksi per tamu oleh pemilik undangan.
// DELETE: hapus tamu. POST: check-in manual (isi checkedInAt).
async function loadOwnedGuest(id: string, guestId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Silakan login dulu." }, { status: 401 }) };
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return { error: NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 }) };
  if (inv.userId !== user.id && user.role !== "admin") {
    return { error: NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 }) };
  }
  const guest = (db.guests ?? []).find((g) => g.id === guestId && g.invitationId === id);
  if (!guest) return { error: NextResponse.json({ error: "Tamu tidak ditemukan." }, { status: 404 }) };
  return { user, db, inv, guest };
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; guestId: string }> }
) {
  const { id, guestId } = await params;
  const ctx = await loadOwnedGuest(id, guestId);
  if ("error" in ctx) return ctx.error;
  ctx.db.guests = ctx.db.guests.filter((g) => g.id !== guestId);
  logActivity(ctx.db, ctx.user.id, "hapus_tamu", "guests", id, `Tamu ${ctx.guest.name} dihapus`);
  await writeDB(ctx.db);
  return NextResponse.json({ ok: true });
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string; guestId: string }> }
) {
  const { id, guestId } = await params;
  const ctx = await loadOwnedGuest(id, guestId);
  if ("error" in ctx) return ctx.error;
  const alreadyCheckedIn = Boolean(ctx.guest.checkedInAt);
  if (!alreadyCheckedIn) {
    ctx.guest.checkedInAt = new Date().toISOString();
    logActivity(ctx.db, ctx.user.id, "checkin_manual", "guests", id, `Check-in manual: ${ctx.guest.name}`);
    await writeDB(ctx.db);
  }
  return NextResponse.json({
    ok: true,
    guest: ctx.guest,
    alreadyCheckedIn,
  });
}
