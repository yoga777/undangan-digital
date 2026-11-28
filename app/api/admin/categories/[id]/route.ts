import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logActivity, readDB, writeDB } from "@/lib/store";

// PATCH /api/admin/categories/[id] — edit kategori.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDB();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
  if (typeof body.name === "string" && body.name.trim()) cat.name = body.name.trim();
  if (typeof body.description === "string") cat.description = body.description.trim();
  if (body.status === "active" || body.status === "inactive") cat.status = body.status;
  logActivity(db, admin.id, "update_category", "categories", cat.id,
    `Admin mengubah kategori ${cat.name}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, category: cat });
}

// DELETE /api/admin/categories/[id] — diblokir bila masih dipakai template.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const db = await readDB();
  const idx = db.categories.findIndex((c) => c.id === id);
  if (idx === -1) return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
  const used = db.templates.filter((t) => t.categoryId === id).length;
  if (used > 0) {
    return NextResponse.json(
      { error: `Kategori masih dipakai oleh ${used} template. Pindahkan templatenya dulu.` },
      { status: 400 }
    );
  }
  const [removed] = db.categories.splice(idx, 1);
  logActivity(db, admin.id, "delete_category", "categories", removed.id,
    `Admin menghapus kategori ${removed.name}`);
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
