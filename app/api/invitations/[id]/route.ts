import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isEditable, logActivity, readDB, writeDB } from "@/lib/store";

// PATCH /api/invitations/[id] — simpan konten & desain dari editor.
// PROTEKSI BACKEND (PRD §3.8): cek kepemilikan + status aktif + belum expired
// di server. Mengembalikan 403 bila tidak memenuhi — bukan hanya UI.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id } = await params;
  const db = readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  if (inv.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 });
  }
  if (!isEditable(inv)) {
    return NextResponse.json(
      { error: "Undangan tidak aktif / sudah kedaluwarsa. Perpanjangan diperlukan untuk mengedit." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  if (body.name) inv.name = String(body.name).slice(0, 120);
  if (body.content) {
    inv.content = { ...inv.content, ...body.content };
  }
  if (body.design) {
    inv.design = { ...inv.design, ...body.design };
  }
  inv.updatedAt = new Date().toISOString();
  logActivity(db, user.id, "edit", "invitations", inv.id, "Konten undangan diperbarui");
  writeDB(db);
  return NextResponse.json({ ok: true });
}
