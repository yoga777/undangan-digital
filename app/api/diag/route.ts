import { NextResponse } from "next/server";

// Endpoint diagnostik SEMENTARA (aktivasi Supabase, 2026-12-01).
// Hanya melaporkan status boolean + host URL publik — tidak pernah nilai kunci.
export async function GET() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  let host = "";
  try {
    host = url ? new URL(url).host : "";
  } catch {
    host = "(url tidak valid)";
  }
  let probe = "";
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/app_state?id=eq.1&select=id`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      });
      const body = await res.text();
      probe = `HTTP ${res.status} ${body.slice(0, 160)}`;
    } catch (e) {
      probe = `fetch gagal: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  return NextResponse.json({
    vercelEnv: process.env.VERCEL_ENV ?? "(tidak ada)",
    hasUrl: Boolean(url),
    urlHost: host,
    hasServiceKey: Boolean(key),
    useSupabase: Boolean(url && key),
    probe,
  });
}
