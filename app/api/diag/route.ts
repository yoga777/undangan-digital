import { NextResponse } from "next/server";

// Endpoint diagnostik SEMENTARA (aktivasi Supabase, 2026-12-01).
// Hanya melaporkan status boolean + host URL publik + statistik struktur
// data (jumlah baris per koleksi) — tidak pernah nilai kunci/konten pribadi.
export async function GET(req: Request) {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  let host = "";
  try {
    host = url ? new URL(url).host : "";
  } catch {
    host = "(url tidak valid)";
  }
  const out: Record<string, unknown> = {
    vercelEnv: process.env.VERCEL_ENV ?? "(tidak ada)",
    hasUrl: Boolean(url),
    urlHost: host,
    hasServiceKey: Boolean(key),
    useSupabase: Boolean(url && key),
  };
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/app_state?id=eq.1&select=data`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      });
      out.probeStatus = res.status;
      if (res.ok) {
        const rows = (await res.json()) as { data: Record<string, unknown> }[];
        const data = rows?.[0]?.data ?? {};
        const counts: Record<string, number> = {};
        for (const [k, v] of Object.entries(data)) {
          if (Array.isArray(v)) counts[k] = v.length;
        }
        out.counts = counts;
        const find = new URL(req.url).searchParams.get("find");
        if (find) {
          const invs = Array.isArray(data.invitations)
            ? (data.invitations as { id?: string }[])
            : [];
          out.findInvitation = invs.some((i) => i.id === find);
          const rsvps = Array.isArray(data.rsvps)
            ? (data.rsvps as { guestName?: string }[])
            : [];
          out.findRsvpName = rsvps.some((r) => r.guestName === find);
        }
      } else {
        out.probeBody = (await res.text()).slice(0, 160);
      }
    } catch (e) {
      out.probe = `fetch gagal: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  return NextResponse.json(out);
}
