import { buildICS } from "@/lib/calendar";
import { isPubliclyVisible, readDB } from "@/lib/store";

// GET /api/invitations/by-slug/[slug]/calendar?event=akad|resepsi — Fase B:
// unduh berkas .ics acara agar tamu bisa menyimpan ke kalender HP.
// Hanya untuk undangan published + aktif.
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const event = new URL(req.url).searchParams.get("event") === "resepsi" ? "resepsi" : "akad";
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv || !isPubliclyVisible(inv)) {
    return new Response("Undangan tidak tersedia.", { status: 404 });
  }
  const c = inv.content;
  const couple = `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`;
  const isAkad = event === "akad";
  const ics = buildICS({
    uid: `${inv.id}-${event}@undangankita`,
    title: `${isAkad ? "Akad Nikah" : "Resepsi Pernikahan"} — ${couple}`,
    date: isAkad ? c.akadDate : c.receptionDate,
    time: isAkad ? c.akadTime : c.receptionTime,
    location: [isAkad ? c.akadVenue : c.receptionVenue, isAkad ? c.akadAddress : c.receptionAddress]
      .filter(Boolean)
      .join(", "),
    details: `Undangan pernikahan ${couple}. Dibagikan melalui UndanganKita.`,
  });
  if (!ics) {
    return new Response("Tanggal acara belum diatur.", { status: 400 });
  }
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="undangan-${slug}-${event}.ics"`,
    },
  });
}
