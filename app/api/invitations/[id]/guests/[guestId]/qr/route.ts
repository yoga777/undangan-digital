import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getCurrentUser } from "@/lib/auth";
import { readDB } from "@/lib/store";

// Fase C — Gambar QR check-in milik tamu (PNG). Isi QR adalah URL halaman
// check-in publik berisi kode tamu; memindainya menandai tamu hadir.
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string; guestId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id, guestId } = await params;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
  if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  if (inv.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 });
  }
  const guest = (db.guests ?? []).find((g) => g.id === guestId && g.invitationId === id);
  if (!guest) return NextResponse.json({ error: "Tamu tidak ditemukan." }, { status: 404 });

  const origin = new URL(req.url).origin;
  const checkinUrl = `${origin}/invitation/${inv.slug}/checkin?kode=${guest.code}`;
  const png = await QRCode.toBuffer(checkinUrl, {
    type: "png",
    width: 480,
    margin: 2,
    color: { dark: "#2B2622", light: "#FFFFFF" },
  });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="qr-${inv.slug}-${guest.code}.png"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
