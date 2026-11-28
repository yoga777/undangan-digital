import { NextResponse } from "next/server";
import { uid } from "@/lib/auth";
import { isPubliclyVisible, readDB, writeDB } from "@/lib/store";

// POST /api/invitations/by-slug/[slug]/view — Fase B: lacak pembuka.
// Dipanggil halaman publik (fetch/sendBeacon) saat tamu membuka undangan.
// Body: { guestName?: string } (dari parameter ?to= pada tautan tamu).
// Hanya dicatat untuk undangan yang published + aktif.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const guestName = String(body.guestName ?? "").trim().slice(0, 80);
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  if (!Array.isArray(db.guestViews)) db.guestViews = [];
  db.guestViews.unshift({
    id: uid("view-"),
    invitationId: inv.id,
    guestName: guestName || null,
    userAgent: (req.headers.get("user-agent") ?? "").slice(0, 200),
    createdAt: new Date().toISOString(),
  });
  // Jaga ukuran koleksi demo tetap wajar.
  if (db.guestViews.length > 5000) db.guestViews = db.guestViews.slice(0, 5000);
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
