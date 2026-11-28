import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { logActivity, readDB, writeDB } from "@/lib/store";

// PATCH /api/admin/users/[id] — edit nama, telepon, role, status.
// Body: { name?, phone?, role?: "user"|"admin", status?: "active"|"suspended" }
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDB();
  const target = db.users.find((u) => u.id === id && u.status !== "deleted");
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });

  const changes: string[] = [];
  if (typeof body.name === "string" && body.name.trim()) {
    target.name = body.name.trim();
    changes.push("nama");
  }
  if (typeof body.phone === "string") {
    target.phone = body.phone.trim();
    changes.push("telepon");
  }
  if (body.role === "user" || body.role === "admin") {
    if (target.role === "admin" && body.role !== "admin") {
      const admins = db.users.filter((u) => u.role === "admin" && u.status === "active");
      if (admins.length <= 1 && target.status === "active") {
        return NextResponse.json(
          { error: "Tidak bisa menurunkan role: ini satu-satunya admin aktif." },
          { status: 400 }
        );
      }
    }
    target.role = body.role;
    changes.push("role");
  }
  if (body.status === "active" || body.status === "suspended") {
    if (body.status === "suspended" && target.id === admin.id) {
      return NextResponse.json({ error: "Tidak bisa menonaktifkan akun Anda sendiri." }, { status: 400 });
    }
    if (body.status === "suspended" && target.role === "admin") {
      const admins = db.users.filter((u) => u.role === "admin" && u.status === "active");
      if (admins.length <= 1) {
        return NextResponse.json(
          { error: "Tidak bisa menonaktifkan: ini satu-satunya admin aktif." },
          { status: 400 }
        );
      }
    }
    target.status = body.status;
    changes.push(body.status === "suspended" ? "dinonaktifkan" : "diaktifkan");
  }
  if (changes.length === 0) {
    return NextResponse.json({ error: "Tidak ada perubahan yang valid." }, { status: 400 });
  }
  logActivity(db, admin.id, "update_user", "users", target.id,
    `Admin mengubah pengguna ${target.email} (${changes.join(", ")})`);
  await writeDB(db);
  return NextResponse.json({
    ok: true,
    user: { id: target.id, name: target.name, email: target.email, phone: target.phone, role: target.role, status: target.status },
  });
}

// DELETE /api/admin/users/[id] — soft-delete (status "deleted").
// Diblokir bila: menghapus diri sendiri, admin terakhir, atau user masih
// memiliki undangan.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: admin, error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const db = await readDB();
  const target = db.users.find((u) => u.id === id && u.status !== "deleted");
  if (!target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  if (target.id === admin.id) {
    return NextResponse.json({ error: "Tidak bisa menghapus akun Anda sendiri." }, { status: 400 });
  }
  if (target.role === "admin") {
    const admins = db.users.filter((u) => u.role === "admin" && u.status !== "deleted");
    if (admins.length <= 1) {
      return NextResponse.json({ error: "Tidak bisa menghapus admin terakhir." }, { status: 400 });
    }
  }
  const owned = db.invitations.filter((i) => i.userId === target.id).length;
  if (owned > 0) {
    return NextResponse.json(
      { error: `Pengguna masih memiliki ${owned} undangan. Hapus undangannya dulu, atau cukup nonaktifkan pengguna ini.` },
      { status: 400 }
    );
  }
  target.status = "deleted";
  logActivity(db, admin.id, "delete_user", "users", target.id,
    `Admin menghapus pengguna ${target.email} (soft-delete)`);
  await writeDB(db);
  return NextResponse.json({ ok: true });
}
