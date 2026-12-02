-- ============================================================================
-- Platform Undangan Pernikahan Digital — Skema PostgreSQL untuk Supabase
-- Jalankan di: Supabase Dashboard > SQL Editor > New query > Run
-- Sesuai PRD §7. Kolom waktu memakai timestamptz; konten/desain memakai jsonb
-- agar data undangan terpisah dari konfigurasi template (PRD §6.3).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  phone text,
  password text not null, -- hash (bcrypt/scrypt) — JANGAN plaintext
  role text not null default 'user' check (role in ('admin','user')),
  status text not null default 'active' check (status in ('active','inactive')),
  email_verified boolean not null default false, -- true untuk akun Google & setelah klik tautan verifikasi
  verify_token text,
  verify_token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------- template catalog
create table if not exists public.template_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  status text not null default 'active'
);

create table if not exists public.invitation_templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.template_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  thumbnail text,
  preview_url text,
  template_config jsonb not null default '{}'::jsonb,
  status text not null default 'published'
    check (status in ('published','draft','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- packages
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  duration_days int not null check (duration_days > 0),
  price numeric(12,0) not null check (price >= 0),
  features jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active','inactive'))
);

-- ------------------------------------------------------------------ orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  order_number text not null unique,
  subtotal numeric(12,0) not null default 0,
  total numeric(12,0) not null default 0,
  status text not null default 'pending'
    check (status in ('pending','awaiting_confirmation','paid','failed','expired','refunded','cancelled')),
  expired_at timestamptz,
  paid_at timestamptz,
  activated_at timestamptz, -- penanda idempotensi aktivasi (1 order = 1 aktivasi)
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  template_id uuid references public.invitation_templates(id) on delete set null,
  package_id uuid references public.packages(id) on delete set null,
  kind text not null default 'new' check (kind in ('new','extension','activation')),
  invitation_id uuid, -- diisi untuk perpanjangan; FK ditambahkan di bawah
  price numeric(12,0) not null,
  duration_days int not null
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_method text,
  payment_gateway text not null default 'midtrans',
  external_reference text, -- Midtrans transaction_id / snap token
  amount numeric(12,0) not null,
  status text not null default 'pending'
    check (status in ('pending','paid','failed','expired')),
  paid_at timestamptz,
  payment_response jsonb,
  proof_image text, -- bukti transfer (data URL) untuk pembayaran QRIS manual
  proof_uploaded_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- invitations
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  template_id uuid references public.invitation_templates(id) on delete set null,
  order_item_id uuid references public.order_items(id) on delete set null,
  name text not null,
  slug text not null unique,
  status text not null default 'pending_payment'
    check (status in ('draft','pending_payment','active','expired','suspended','archived')),
  published boolean not null default false, -- TERPISAH dari status masa aktif
  started_at timestamptz,
  expired_at timestamptz,
  -- Fase B: PIN privat (null = tanpa PIN) & mode ucapan terima kasih
  pin text check (pin is null or pin ~ '^[0-9]{4,6}$'),
  thank_you_enabled boolean not null default false,
  thank_you_message text not null default '',
  thank_you_photo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Fase A+B (idempoten untuk database yang sudah terlanjur dibuat):
alter table public.invitations
  drop constraint if exists invitations_status_check;
alter table public.invitations
  add constraint invitations_status_check
  check (status in ('draft','pending_payment','active','expired','suspended','archived'));
alter table public.orders
  drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending','awaiting_confirmation','paid','failed','expired','refunded','cancelled'));
alter table public.payments add column if not exists proof_image text;
alter table public.payments add column if not exists proof_uploaded_at timestamptz;
alter table public.invitations add column if not exists pin text;
alter table public.invitations add column if not exists thank_you_enabled boolean not null default false;
alter table public.invitations add column if not exists thank_you_message text not null default '';
alter table public.invitations add column if not exists thank_you_photo text not null default '';
alter table public.order_items
  drop constraint if exists order_items_kind_check;
alter table public.order_items
  add constraint order_items_kind_check
  check (kind in ('new','extension','activation'));

alter table public.order_items
  add constraint order_items_invitation_fk
  foreign key (invitation_id) references public.invitations(id) on delete set null;

create table if not exists public.invitation_contents (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  section text not null, -- mempelai | acara | pembuka | love_story | amplop | ...
  content jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  updated_at timestamptz not null default now(),
  unique (invitation_id, section)
);

create table if not exists public.invitation_designs (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete cascade,
  design_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.invitation_media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  media_type text not null check (media_type in ('photo','video','music')),
  file_url text not null,
  file_name text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.invitation_rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null,
  attendance_status text not null default 'hadir'
    check (attendance_status in ('hadir','tidak_hadir','ragu')),
  guest_count int not null default 1,
  message text,
  created_at timestamptz not null default now()
);

create table if not exists public.invitation_guestbooks (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null,
  message text not null,
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now()
);

-- Fase B: lacak pembuka — catatan tamu membuka halaman publik undangan.
create table if not exists public.guest_views (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text, -- dari parameter ?to= pada tautan per-tamu (nullable)
  user_agent text,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------- supporting
create table if not exists public.invitation_extensions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  previous_expired_at timestamptz,
  new_expired_at timestamptz not null,
  duration_days int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  action text not null,
  module text not null,
  reference_id uuid,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text,
  description text
);

create index if not exists idx_invitations_user on public.invitations(user_id);
create index if not exists idx_invitations_slug on public.invitations(slug);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_rsvps_invitation on public.invitation_rsvps(invitation_id);
create index if not exists idx_guest_views_invitation on public.guest_views(invitation_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — catatan implementasi produksi:
-- 1. alter table ... enable row level security untuk semua tabel di atas.
-- 2. Policy inti (PRD §6.1, anti-IDOR):
--    - users: hanya baris milik sendiri (auth.uid() = id), admin bypass via
--      service role di server.
--    - invitations: SELECT/UPDATE hanya where user_id = auth.uid();
--      halaman publik membaca lewat view/endpoint server yang memeriksa
--      published = true AND status = 'active' AND expired_at > now().
--    - orders/payments: hanya milik user yang login.
--    - invitation_rsvps/guestbooks: INSERT publik (anon) untuk undangan yang
--      published+active; SELECT hanya pemilik undangan.
-- 3. Semua mutasi editor WAJIB dicek ulang di server (API route) — RLS adalah
--    lapis kedua, bukan satu-satunya proteksi masa aktif.
-- Contoh:
--   alter table public.invitations enable row level security;
--   create policy "owner full access" on public.invitations
--     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- ============================================================================

-- Seed paket contoh (sesuai PRD §3.3)
insert into public.packages (name, description, duration_days, price, features) values
  ('Basic',    'Akses undangan selama 30 hari',  30,  49000,  '["1 undangan","Semua fitur editor","RSVP & buku tamu"]'::jsonb),
  ('Standard', 'Akses undangan selama 90 hari',  90,  99000,  '["1 undangan","Semua fitur editor","RSVP & buku tamu","Amplop digital"]'::jsonb),
  ('Premium',  'Akses undangan selama 180 hari', 180, 149000, '["1 undangan","Semua fitur editor","RSVP & buku tamu","Amplop digital","Musik latar"]'::jsonb)
on conflict do nothing;

-- ============================================================================
-- PENYIMPAN STATE APLIKASI (lib/store.ts — mode Supabase)
-- Seluruh state aplikasi (users, invitations, orders, rsvps, guests, dst.)
-- disimpan sebagai SATU baris JSONB (id = 1) dan dibaca/ditulis lib/store.ts
-- lewat REST PostgREST memakai service role key. RLS aktif TANPA policy
-- publik: anon/authenticated tidak bisa mengakses tabel ini sama sekali,
-- sedangkan service role melewati RLS. Konkurensi bersifat last-write-wins.
-- ============================================================================
create table if not exists public.app_state (
  id integer primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_state enable row level security;
