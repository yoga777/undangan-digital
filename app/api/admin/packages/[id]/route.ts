import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logActivity, readDB, writeDB } from "@/lib/store";

// PATCH /api/admin/packages/[id] — edit paket.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDB();
  const pkg = db.packages.find((p) => p.id === id);
  if (!pkg) return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });

  if (typeof body.name === "string" && body.name.trim()) pkg.name = body.name.trim();
  if (typeof body.description === "string") pkg.description = body.description.trim();
  if (body.durationDays !== undefined) {
    const d = Number(body.durationDays);
    if (!Number.isFinite(d) || d <= 0) {
      return NextResponse.json({ error: "Durasi harus angka lebih dari 0 hari." }, { status: 400 });
    }
    pkg.durationDays = Math.round(d);
  }
  if (body.price !== undefined) {
    const p = Number(body.price);
    if (!Number.isFinite(p) || p < 0) {
      return NextResponse.json({ error: "Harga harus angka 0 atau lebih." }, { status: 400 });
    }
    pkg.price = Math.round(p);
  }
  if (body.features !== undefined) {
    pkg.features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : String(body.features).split(",").map((f) => f.trim()).filter(Boolean);
  }
  if (body.status === "active" || body.status === "inactive") pkg.status = body.status;

  logActivity(db, admin.id, "update_package", "packages", pkg.id,
    `Admin mengubah paket ${pkg.name} (${pkg.durationDays} hari, Rp${pkg.price}, ${pkg.status})`);
  await writeDB(db);
  return NextResponse.json({ ok: true, package: pkg });
}

// DELETE /api/admin/packages/[id] — hapus paket bila belum dipakai order.
// Bila sudah dipakai, tolak dan sarankan menonaktifkan.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const db = await readDB();
  const idx = db.packages.findIndex((p) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "Paket tidak ditemukan." }, { status: 404 });
  const used = db.orders.some((o) => o.items.some((i) => i.packageId === id));
  if (used) {
    return NextResponse.json(
      { error: "Paket sudah dipakai oleh transaksi. Nonaktifkan saja agar tidak bisa dibeli lagi." },
      { status: 400 }
    );
  }
  const [removed] = db.packages.splice(idx, 1);
  logActivity(db, admin.id, "delete_package", "packages", removed.id,
    `Admin menghapus paket ${removed.name}`);
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
