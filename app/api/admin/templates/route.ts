import { NextResponse } from "next/server";
import { requireAdmin, reqString } from "@/lib/admin";
import { uid } from "@/lib/auth";
import { logActivity, readDB, slugify, writeDB } from "@/lib/store";
import type { InvitationTemplate, TemplateConfig } from "@/lib/types";

const FONTS: TemplateConfig["displayFont"][] = [
  "Playfair Display",
  "Cormorant Garamond",
  "Great Vibes",
  "Montserrat",
];
const LAYOUTS: TemplateConfig["layout"][] = ["klasik", "modern", "botanikal"];
const BODY_FONTS = ["Poppins", "Inter", "Quicksand", "Montserrat"];

// POST /api/admin/templates — buat template baru.
// Body: { name, categoryId, description?, thumbnail?, features?: string|string[],
//         primaryColor?, displayFont?, status?: "published"|"draft" }
export async function POST(req: Request) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const name = reqString(body, "name");
  const categoryId = reqString(body, "categoryId");
  if (!name) return NextResponse.json({ error: "Nama template wajib diisi." }, { status: 400 });
  if (!categoryId) return NextResponse.json({ error: "Kategori wajib dipilih." }, { status: 400 });

  const db = await readDB();
  if (!db.categories.some((c) => c.id === categoryId)) {
    return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
  }
  let slug = slugify(name);
  if (db.templates.some((t) => t.slug === slug)) slug = slug + "-" + uid("").slice(0, 4);

  const features = Array.isArray(body.features)
    ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
    : typeof body.features === "string"
      ? body.features.split(",").map((f: string) => f.trim()).filter(Boolean)
      : [];
  const font = FONTS.includes(body.displayFont) ? body.displayFont : "Playfair Display";
  const layout = LAYOUTS.includes(body.layout) ? body.layout : "klasik";
  const bodyFont = BODY_FONTS.includes(body.bodyFont) ? body.bodyFont : "Poppins";
  const primaryColor =
    typeof body.primaryColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.primaryColor)
      ? body.primaryColor
      : "#2563EB";

  const tpl: InvitationTemplate = {
    id: uid("tpl-"),
    categoryId,
    name,
    slug,
    description: typeof body.description === "string" ? body.description.trim() : "",
    thumbnail: typeof body.thumbnail === "string" ? body.thumbnail.trim() : "",
    features,
    config: {
      primaryColor,
      secondaryColor: "#F7F9FC",
      backgroundColor: "#F7F9FC",
      textColor: "#2B2622",
      displayFont: font,
      bodyFont,
      layout,
      accentLabel: name.toUpperCase(),
    },
    status: body.status === "published" ? "published" : "draft",
    createdAt: new Date().toISOString(),
  };
  db.templates.push(tpl);
  logActivity(db, admin.id, "create_template", "templates", tpl.id,
    `Admin membuat template ${tpl.name} (status ${tpl.status})`);
  await writeDB(db);
  return NextResponse.json({ ok: true, template: tpl }, { status: 201 });
}
