import { NextResponse } from "next/server";
import { isPubliclyVisible, readDB } from "@/lib/store";

// GET /api/invitations/by-slug/[slug]/guestbooks — daftar ucapan tampil
// untuk Layar Ucapan (Fase B) yang melakukan polling berkala.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  const wishes = db.guestbooks
    .filter((g) => g.invitationId === inv.id && g.status === "visible")
    .slice(0, 100)
    .map((g) => ({ guestName: g.guestName, message: g.message, createdAt: g.createdAt }));
  return NextResponse.json({ ok: true, wishes });
}
