import { NextResponse } from "next/server";
import { requireAdmin, reqString } from "@/lib/admin";
import { uid } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { TemplateCategory } from "@/lib/types";

// POST /api/admin/categories — buat kategori template baru.
export async function POST(req: Request) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const name = reqString(body, "name");
  if (!name) return NextResponse.json({ error: "Nama kategori wajib diisi." }, { status: 400 });
  const cat: TemplateCategory = {
    id: uid("cat-"),
    name,
    description: typeof body.description === "string" ? body.description.trim() : "",
    status: body.status === "inactive" ? "inactive" : "active",
  };
  const db = await readDB();
  db.categories.push(cat);
  logActivity(db, admin.id, "create_category", "categories", cat.id,
    `Admin membuat kategori ${cat.name}`);
  await writeDB(db);
  return NextResponse.json({ ok: true, category: cat }, { status: 201 });
}
