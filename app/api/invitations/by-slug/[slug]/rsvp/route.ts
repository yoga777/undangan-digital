import { NextResponse } from "next/server";
import { uid } from "@/lib/auth";
import { isPubliclyVisible, readDB, writeDB } from "@/lib/store";

// POST /api/invitations/by-slug/[slug]/rsvp — RSVP + buku tamu dari tamu publik.
// Hanya diterima bila undangan published + aktif + belum expired.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const guestName = String(body.guestName ?? "").trim().slice(0, 80);
  const message = String(body.message ?? "").trim().slice(0, 500);
  if (!guestName) {
    return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
  }
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  const now = new Date().toISOString();
  db.rsvps.unshift({
    id: uid("rsvp-"),
    invitationId: inv.id,
    guestName,
    attendanceStatus: ["hadir", "tidak_hadir", "ragu"].includes(body.attendanceStatus)
      ? body.attendanceStatus
      : "hadir",
    guestCount: Math.min(10, Math.max(1, Number(body.guestCount) || 1)),
    message,
    createdAt: now,
  });
  if (message) {
    db.guestbooks.unshift({
      id: uid("gb-"),
      invitationId: inv.id,
      guestName,
      message,
      status: "visible",
      createdAt: now,
    });
  }
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
