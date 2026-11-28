import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { TemplateConfig } from "@/lib/types";

const FONTS: TemplateConfig["displayFont"][] = [
  "Playfair Display",
  "Cormorant Garamond",
  "Great Vibes",
  "Montserrat",
];
const LAYOUTS: TemplateConfig["layout"][] = ["klasik", "modern", "botanikal"];
const BODY_FONTS = ["Poppins", "Inter", "Quicksand", "Montserrat"];

// PATCH /api/admin/templates/[id] — edit template, termasuk publish/unpublish.
// Body: { name?, categoryId?, description?, thumbnail?, features?,
//         primaryColor?, displayFont?, bodyFont?, layout?,
//         status?: "published"|"draft"|"archived" }
// Config dimutasi per-field (bukan dibangun ulang), jadi field config yang
// tidak dikirim form — termasuk layout/bodyFont — selalu dipertahankan.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDB();
  const tpl = db.templates.find((t) => t.id === id);
  if (!tpl) return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 404 });

  if (typeof body.name === "string" && body.name.trim()) tpl.name = body.name.trim();
  if (typeof body.categoryId === "string" && body.categoryId) {
    if (!db.categories.some((c) => c.id === body.categoryId)) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
    }
    tpl.categoryId = body.categoryId;
  }
  if (typeof body.description === "string") tpl.description = body.description.trim();
  if (typeof body.thumbnail === "string") tpl.thumbnail = body.thumbnail.trim();
  if (body.features !== undefined) {
    tpl.features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : String(body.features).split(",").map((f) => f.trim()).filter(Boolean);
  }
  if (typeof body.primaryColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.primaryColor)) {
    tpl.config.primaryColor = body.primaryColor;
  }
  if (FONTS.includes(body.displayFont)) tpl.config.displayFont = body.displayFont;
  if (LAYOUTS.includes(body.layout)) tpl.config.layout = body.layout;
  if (BODY_FONTS.includes(body.bodyFont)) tpl.config.bodyFont = body.bodyFont;
  if (body.status === "published" || body.status === "draft" || body.status === "archived") {
    tpl.status = body.status;
  }
  logActivity(db, admin.id, "update_template", "templates", tpl.id,
    `Admin mengubah template ${tpl.name} (status ${tpl.status})`);
  await writeDB(db);
  return NextResponse.json({ ok: true, template: tpl });
}

// DELETE /api/admin/templates/[id] — hanya bila tidak ada undangan yang
// memakainya. Bila dipakai, tolak dan arahkan untuk mengarsipkan.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const db = await readDB();
  const idx = db.templates.findIndex((t) => t.id === id);
  if (idx === -1) return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 404 });
  const used = db.invitations.filter((i) => i.templateId === id).length;
  if (used > 0) {
    return NextResponse.json(
      { error: `Template masih dipakai oleh ${used} undangan, jadi tidak bisa dihapus. Arsipkan saja agar tidak muncul di katalog.` },
      { status: 400 }
    );
  }
  const [removed] = db.templates.splice(idx, 1);
  logActivity(db, admin.id, "delete_template", "templates", removed.id,
    `Admin menghapus template ${removed.name}`);
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
