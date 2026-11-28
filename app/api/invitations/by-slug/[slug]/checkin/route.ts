import { NextResponse } from "next/server";
import { isPubliclyVisible, readDB, writeDB } from "@/lib/store";
import type { DB, Invitation } from "@/lib/types";

// Fase C — Check-in publik tamu via QR / kode.
// POST {code}: catat kehadiran tamu (idempoten — kode yang sudah check-in
// membalas alreadyCheckedIn). GET: ringkasan untuk Layar Sapa (10 check-in
// terakhir + total hadir). Hanya untuk undangan published + aktif.
async function findPublicInvitation(slug: string) {
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) return { db, inv: null };
  return { db, inv };
}

// Info tampilan untuk halaman check-in & Layar Sapa (klien): nama mempelai
// + warna template agar kedua layar mengikuti tema undangan.
function displayInfo(db: DB, inv: Invitation) {
  const template = db.templates.find((t) => t.id === inv.templateId);
  const c = inv.content;
  return {
    coupleTitle: `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`,
    primaryColor: inv.design.primaryColor || template?.config.primaryColor || "#2563EB",
    backgroundColor: template?.config.backgroundColor || "#FAF6EF",
    textColor: template?.config.textColor || "#2B2622",
  };
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "").trim().toUpperCase().slice(0, 12);
  if (!code) {
    return NextResponse.json({ error: "Kode tamu wajib diisi." }, { status: 400 });
  }
  const { db, inv } = await findPublicInvitation(slug);
  if (!inv) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  const guest = (db.guests ?? []).find(
    (g) => g.invitationId === inv.id && g.code.toUpperCase() === code
  );
  if (!guest) {
    return NextResponse.json(
      { error: "Kode tidak dikenal. Periksa kembali kode pada undangan Anda." },
      { status: 404 }
    );
  }
  const alreadyCheckedIn = Boolean(guest.checkedInAt);
  if (!alreadyCheckedIn) {
    guest.checkedInAt = new Date().toISOString();
    await writeDB(db);
  }
  return NextResponse.json({
    ok: true,
    name: guest.name,
    group: guest.group,
    checkedInAt: guest.checkedInAt,
    alreadyCheckedIn,
    ...displayInfo(db, inv),
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { db, inv } = await findPublicInvitation(slug);
  if (!inv) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  const arrived = (db.guests ?? [])
    .filter((g) => g.invitationId === inv.id && g.checkedInAt)
    .sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt)));
  return NextResponse.json({
    ok: true,
    total: arrived.length,
    recent: arrived.slice(0, 10).map((g) => ({
      name: g.name,
      group: g.group,
      checkedInAt: g.checkedInAt,
    })),
    ...displayInfo(db, inv),
  });
}
