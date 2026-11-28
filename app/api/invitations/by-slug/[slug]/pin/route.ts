import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { pinAccessToken, pinCookieName } from "@/lib/guest";
import { isPubliclyVisible, readDB } from "@/lib/store";

// POST /api/invitations/by-slug/[slug]/pin — Fase B: tamu memasukkan PIN
// undangan privat. PIN benar → cookie bertanda tangan HMAC (24 jam) yang
// diverifikasi server pada render halaman publik. Body: { pin }
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const pin = String(body.pin ?? "").trim();
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) {
    return NextResponse.json({ error: "Undangan tidak tersedia." }, { status: 404 });
  }
  if (!inv.pin) {
    return NextResponse.json({ ok: true, noPin: true });
  }
  if (pin !== inv.pin) {
    return NextResponse.json({ error: "PIN salah. Periksa kembali undangan dari mempelai." }, { status: 401 });
  }
  const cookieStore = await cookies();
  cookieStore.set(pinCookieName(inv.id), pinAccessToken(inv.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 jam
  });
  return NextResponse.json({ ok: true });
}
