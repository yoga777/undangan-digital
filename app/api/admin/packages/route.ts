import { NextResponse } from "next/server";
import { requireAdmin, reqString } from "@/lib/admin";
import { uid } from "@/lib/auth";
import { logActivity, readDB, writeDB } from "@/lib/store";
import type { Package } from "@/lib/types";

// POST /api/admin/packages — buat paket baru.
// Body: { name, durationDays, price, description?, features?: string[] | string, status? }
export async function POST(req: Request) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const body = await req.json().catch(() => ({}));
  const name = reqString(body, "name");
  const durationDays = Number(body.durationDays);
  const price = Number(body.price);
  if (!name) return NextResponse.json({ error: "Nama paket wajib diisi." }, { status: 400 });
  if (!Number.isFinite(durationDays) || durationDays <= 0) {
    return NextResponse.json({ error: "Durasi harus angka lebih dari 0 hari." }, { status: 400 });
  }
  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: "Harga harus angka 0 atau lebih." }, { status: 400 });
  }
  const features = Array.isArray(body.features)
    ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
    : typeof body.features === "string"
      ? body.features.split(",").map((f: string) => f.trim()).filter(Boolean)
      : [];
  const pkg: Package = {
    id: uid("pkg-"),
    name,
    description: typeof body.description === "string" ? body.description.trim() : "",
    durationDays: Math.round(durationDays),
    price: Math.round(price),
    features,
    status: body.status === "inactive" ? "inactive" : "active",
  };
  const db = await readDB();
  db.packages.push(pkg);
  logActivity(db, admin.id, "create_package", "packages", pkg.id,
    `Admin membuat paket ${pkg.name} (${pkg.durationDays} hari, Rp${pkg.price})`);
  await writeDB(db);
  return NextResponse.json({ ok: true, package: pkg }, { status: 201 });
}
