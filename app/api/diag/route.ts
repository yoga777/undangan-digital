import { NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/store";

// Endpoint diagnostik SEMENTARA (aktivasi Supabase, 2026-12-01).
// ?cleanup=supa-test — hapus RSVP/buku tamu uji berawalan "Supa" yang
// ditulis selama pengujian aktivasi, lalu tulis kembali DB-nya.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (sp.get("cleanup") === "supa-test") {
    const db = await readDB();
    const before = { rsvps: db.rsvps.length, guestbooks: db.guestbooks.length };
    db.rsvps = db.rsvps.filter((r) => !r.guestName.startsWith("Supa"));
    db.guestbooks = db.guestbooks.filter((g) => !g.guestName.startsWith("Supa"));
    await writeDB(db);
    return NextResponse.json({
      removed: {
        rsvps: before.rsvps - db.rsvps.length,
        guestbooks: before.guestbooks - db.guestbooks.length,
      },
    });
  }
  return NextResponse.json({ error: "not found" }, { status: 404 });
}
