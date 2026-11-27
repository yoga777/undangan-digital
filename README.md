# UndanganKita — Platform Undangan Pernikahan Digital (MVP Fase 1+2)

SaaS undangan pernikahan digital sesuai PRD v1.0: katalog template → pilih paket
durasi → bayar → undangan aktif otomatis → editor konten/desain → publish ke
`/invitation/{slug}` → proteksi masa aktif di backend → perpanjangan.

**Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS 3 + Supabase
(skema siap pakai) + Midtrans Sandbox (Snap + webhook terverifikasi).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev        # http://localhost:3000
# atau build produksi:
npm run build && npm start
```

Tidak perlu kunci apa pun untuk demo: tanpa env Supabase/Midtrans, aplikasi
berjalan dalam **mode demo** dengan data persisten di `data/db.json`
(file dibuat otomatis dari seed saat pertama jalan; hapus file itu untuk reset).

> **Catatan deploy Vercel (mode demo):** filesystem serverless Vercel bersifat
> read-only/ephemeral, jadi saat env `VERCEL` terdeteksi, `lib/store.ts`
> menyalin seed `data/db.json` ke `/tmp/undangan-db.json` pada pemakaian
> pertama dan membaca/menulis di sana. Artinya data demo (akun baru, order,
> RSVP) **bisa ter-reset saat cold start atau redeploy** — ini keterbatasan
> mode demo, bukan bug. Perbaikan permanennya adalah migrasi data layer ke
> Supabase (skema sudah siap di `supabase/schema.sql`).

## Akun Demo (seed)

| Role  | Email          | Password  |
|-------|----------------|-----------|
| Admin | admin@demo.id  | admin123  |
| User  | user@demo.id   | user123   |

User demo memiliki 2 undangan contoh:
- `/invitation/andi-sinta` — aktif & terpublikasi (contoh halaman publik lengkap).
- `budi-rina` — sudah expired (editor & publik terkunci; uji tombol Perpanjang).

## Mode Demo vs Produksi

### Pembayaran
- **Tanpa `MIDTRANS_SERVER_KEY`**: halaman pembayaran menampilkan label jelas
  **“DEMO / SANDBOX-SIMULASI”**. Tombol bayar mensimulasikan pembayaran
  berhasil dan memanggil **fungsi aktivasi yang sama** (`lib/activate.ts`)
  dengan jalur webhook sungguhan. Aktivasi bersifat **idempoten** — satu
  pembayaran hanya mengaktifkan satu kali (PRD Business Rule #13).
- **Dengan kunci Midtrans**: checkout membuat transaksi Snap asli (sandbox),
  user membayar di halaman Midtrans, dan aktivasi HANYA terjadi lewat
  `POST /api/payments/webhook` setelah **verifikasi signature**
  `sha512(order_id + status_code + gross_amount + server_key)`.

### Database
- Mode demo memakai store JSON server-side (`lib/store.ts`) agar seluruh alur
  bisa didemokan end-to-end tanpa project Supabase.
- `lib/supabase.ts` menyediakan klien Supabase yang aktif bila env terisi.
  Untuk produksi: buat project di supabase.com → jalankan
  `supabase/schema.sql` di SQL Editor (berisi semua tabel PRD §7 + catatan
  RLS anti-IDOR) → isi env → ganti implementasi `lib/store.ts` dengan query
  Supabase (tanda tangan `readDB/writeDB` adalah titik integrasinya).

## Menghubungkan Kunci Asli

Salin `.env.example` menjadi `.env.local`, lalu isi:

```
NEXT_PUBLIC_SUPABASE_URL=...            # Supabase > Settings > API
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
MIDTRANS_SERVER_KEY=SB-Mid-server-...   # Midtrans Sandbox > Settings > Access Keys
MIDTRANS_CLIENT_KEY=SB-Mid-client-...
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-...
APP_URL=http://localhost:3000
```

Untuk webhook lokal, arahkan Notification URL Midtrans ke
`{APP_URL}/api/payments/webhook` (gunakan tunnel seperti ngrok/cloudflared
saat pengujian lokal).

## Checklist Fitur vs Acceptance Criteria PRD §11

| # | Kriteria | Status |
|---|----------|--------|
| 1 | Registrasi & login user | ✅ (password di-hash scrypt, sesi via cookie httpOnly) |
| 2 | Pilih template dari katalog (cari + filter kategori) | ✅ 3 template seed: Elegan Gold, Minimal Putih, Rustic Botanical |
| 3 | Pilih paket durasi (30/90/180 hari) | ✅ Basic Rp49.000 · Standard Rp99.000 · Premium Rp149.000 |
| 4 | Melakukan pembayaran | ✅ Midtrans Snap bila kunci ada; simulasi berlabel jelas bila tidak |
| 5 | Pembayaran berhasil → undangan aktif otomatis | ✅ via `activateOrder()` idempoten (webhook & demo) |
| 6 | Akses editor undangan milik sendiri | ✅ cek kepemilikan di server |
| 7 | Ubah konten & desain | ✅ mempelai, acara, love story, galeri, musik, amplop, warna, font |
| 8 | Preview & publikasi | ✅ preview privat + toggle publish |
| 9 | URL publik selama masa aktif | ✅ `/invitation/[slug]`: cover, countdown, RSVP, buku tamu, amplop, share WA |
| 10 | Edit terblokir setelah expired | ✅ API mengembalikan 403 (bukan hanya UI) |
| 11 | Akses publik terblokir setelah expired | ✅ halaman “Tidak Tersedia” |
| 12 | Perpanjangan masa aktif | ✅ aktif: ditambah dari expired_at lama; expired: dari waktu bayar; tercatat di `invitation_extensions` |
| 13 | Admin mengelola user, template, transaksi, undangan | ✅ dashboard admin + suspend/aktifkan/+30 hari manual |
| 14 | User tidak bisa akses undangan user lain | ✅ 403/404 di halaman & API (anti-IDOR) |
| 15 | Riwayat transaksi & perubahan masa aktif | ✅ tabel orders/payments + invitation_extensions + activity_logs |

## Struktur Penting

```
app/            # App Router: halaman publik, dashboard, admin, API routes
components/     # UI: PublicInvitation, EditorForm, RsvpForm, Countdown, dll.
lib/
  store.ts      # data layer demo (JSON) + seed + helper status kedaluwarsa
  activate.ts   # fungsi aktivasi tunggal & idempoten (baru + perpanjangan)
  midtrans.ts   # Snap + verifikasi signature webhook
  supabase.ts   # klien Supabase (aktif bila env terisi)
  auth.ts       # hashing scrypt + sesi cookie
supabase/schema.sql  # skema PostgreSQL lengkap (PRD §7) + catatan RLS
data/db.json    # data demo persisten (dibuat otomatis, jangan di-commit)
```

## Belum Termasuk (Fase 3+ PRD)

Notifikasi WhatsApp/email, statistik pengunjung undangan, kupon/promo,
upload file langsung (saat ini URL media), grafik pendapatan visual,
dan migrasi data layer demo ke query Supabase sungguhan.
