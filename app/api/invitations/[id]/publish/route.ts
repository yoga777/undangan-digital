import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { effectiveStatus, logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/invitations/[id]/publish  Body: { published: boolean }
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id } = await params;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  if (inv.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const published = Boolean(body.published);
  if (published && effectiveStatus(inv) !== "active") {
    return NextResponse.json(
      { error: "Hanya undangan aktif yang dapat dipublikasikan." },
      { status: 403 }
    );
  }
  inv.published = published;
  inv.updatedAt = new Date().toISOString();
  logActivity(db, user.id, published ? "publish" : "unpublish", "invitations", inv.id,
    `Undangan ${published ? "dipublikasikan" : "dibatalkan publikasinya"}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, published });
}
