-- ============================================================================
-- Platform Undangan Pernikahan Digital — Skema PostgreSQL untuk Neon
-- Jalankan di: Neon Console > SQL Editor (opsional — lihat catatan di bawah)
--
-- lib/store.ts (mode Neon) membuat tabel ini OTOMATIS saat pertama kali
-- diakses (create table if not exists), jadi file ini hanya dokumentasi /
-- referensi bila ingin menyiapkan tabel lebih dulu secara manual.
--
-- Bentuknya setara dengan tabel penyimpan state pada mode Supabase
-- (supabase/schema.sql > public.app_state): SELURUH state aplikasi
-- (users, invitations, orders, rsvps, guests, dst.) disimpan sebagai SATU
-- baris JSONB (id = 1) dan dibaca/ditulis lib/store.ts lewat koneksi
-- Postgres langsung (@neondatabase/serverless, env DATABASE_URL).
-- Perbedaan nama kolom dokumen: di Neon kolomnya bernama `state`
-- (mengikuti pola app_state proyek TimelineIT), sedangkan di Supabase
-- kolomnya bernama `data`. Isi JSON-nya identik.
--
-- Impor satu kali: bila baris Neon masih kosong dan env Supabase masih
-- terisi, lib/store.ts menyalin state dari Supabase ke Neon secara
-- otomatis (insert-if-absent) pada request pertama — data produksi ikut
-- pindah, bukan mulai dari seed.
-- ============================================================================

create table if not exists app_state (
  id int primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
