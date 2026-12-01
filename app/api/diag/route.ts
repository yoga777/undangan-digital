import { NextResponse } from "next/server";

// Endpoint diagnostik aktivasi Supabase (2026-12-01) — SUDAH DINONAKTIFKAN
// permanen setelah aktivasi terbukti live. Selalu 404.
export async function GET() {
  return NextResponse.json({ error: "not found" }, { status: 404 });
}
