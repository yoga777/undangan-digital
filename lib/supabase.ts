import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ---------------------------------------------------------------------------
// Klien Supabase — dibuat hanya bila env tersedia. MVP demo berjalan tanpa
// Supabase (data layer JSON di lib/store.ts). Untuk produksi:
//   1. Buat project Supabase, jalankan supabase/schema.sql di SQL Editor.
//   2. Isi env di .env.local (lihat .env.example).
//   3. Ganti implementasi lib/store.ts dengan query ke klien di bawah ini.
// ---------------------------------------------------------------------------

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

// Hanya untuk server (melewati RLS) — jangan pernah diekspos ke browser.
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
