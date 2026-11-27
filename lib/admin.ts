import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import type { User } from "./types";

// Guard tunggal untuk semua route /api/admin/**.
// Mengembalikan { user } bila pemanggil adalah admin aktif; selain itu
// { error } berupa NextResponse siap pakai: 401 bila belum login,
// 403 bila login tapi bukan admin.
export async function requireAdmin(): Promise<
  { user: User; error: null } | { user: null; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Silakan login dulu." }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      user: null,
      error: NextResponse.json({ error: "Khusus admin." }, { status: 403 }),
    };
  }
  return { user, error: null };
}

// Validasi field string wajib dari body JSON.
export function reqString(body: Record<string, unknown>, key: string): string | null {
  const v = body[key];
  if (typeof v !== "string" || v.trim() === "") return null;
  return v.trim();
}
