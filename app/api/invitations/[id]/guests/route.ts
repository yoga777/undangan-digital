import { NextResponse } from "next/server";
import { getCurrentUser, uid } from "@/lib/auth";
import { generateGuestCode, logActivity, readDB, writeDB } from "@/lib/store";
import type { InvitationGuest } from "@/lib/types";

// Fase C — Kelola daftar tamu (QR check-in). Hanya pemilik undangan (atau
// admin). GET: daftar tamu. POST: tambah satu tamu {name, group} atau
// massal {names: string[] | string} (satu nama per baris).
async function loadOwnedInvitation(id: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Silakan login dulu." }, { status: 401 }) };
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return { error: NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 }) };
  if (inv.userId !== user.id && user.role !== "admin") {
    return { error: NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 }) };
  }
  return { user, db, inv };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await loadOwnedInvitation(id);
  if ("error" in ctx) return ctx.error;
  const guests = (ctx.db.guests ?? [])
    .filter((g) => g.invitationId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return NextResponse.json({ ok: true, slug: ctx.inv.slug, guests });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await loadOwnedInvitation(id);
  if ("error" in ctx) return ctx.error;
  const { db, inv, user } = ctx;
  const body = await req.json().catch(() => ({}));

  // Normalisasi daftar nama: massal (array / string multi-baris) atau tunggal.
  let names: { name: string; group: string }[] = [];
  if (Array.isArray(body.names)) {
    names = body.names
      .flatMap((n: unknown) => String(n ?? "").split("\n"))
      .map((n: string) => ({ name: n.trim().slice(0, 80), group: String(body.group ?? "").trim().slice(0, 60) }))
      .filter((n: { name: string }) => n.name);
  } else if (typeof body.names === "string") {
    names = body.names
      .split("\n")
      .map((n: string) => ({ name: n.trim().slice(0, 80), group: String(body.group ?? "").trim().slice(0, 60) }))
      .filter((n: { name: string }) => n.name);
  } else if (body.name) {
    names = [{ name: String(body.name).trim().slice(0, 80), group: String(body.group ?? "").trim().slice(0, 60) }];
  }
  names = names.filter((n) => n.name).slice(0, 500);
  if (names.length === 0) {
    return NextResponse.json({ error: "Nama tamu wajib diisi." }, { status: 400 });
  }

  if (!Array.isArray(db.guests)) db.guests = [];
  const existingCodes = db.guests.filter((g) => g.invitationId === inv.id).map((g) => g.code);
  const now = new Date().toISOString();
  const created: InvitationGuest[] = names.map((n) => {
    const code = generateGuestCode(existingCodes);
    existingCodes.push(code);
    return {
      id: uid("guest-"),
      invitationId: inv.id,
      name: n.name,
      group: n.group,
      code,
      checkedInAt: null,
      createdAt: now,
    };
  });
  db.guests.push(...created);
  logActivity(db, user.id, "tambah_tamu", "guests", inv.id, `${created.length} tamu ditambahkan`);
  await writeDB(db);
  return NextResponse.json({ ok: true, guests: created });
}
