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

> **Sesi login bersifat stateless.** Cookie sesi membawa payload
> `{ uid, exp }` yang ditandatangani HMAC-SHA256 (`lib/auth.ts`) — tidak ada
> sesi yang disimpan di server/DB. Ini disengaja: di serverless, sesi
> server-side di file `/tmp` tidak konsisten antar-instance (login berhasil
> di satu instance, request berikutnya dilayani instance lain yang tidak
> mengenal sesi itu → user terpental ke `/login`). Isi env
> **`SESSION_SECRET`** dengan string acak yang panjang di produksi
> (Vercel → Settings → Environment Variables); tanpa env itu dipakai
> konstanta demo yang TIDAK aman untuk produksi.

## Fitur Auth & Branding (update)

- **Logo & favicon** — logo resmi dua cincin pernikahan yang saling bertaut
  (emas `#B08D57`, tanpa gradien) di `public/logo.svg`, dipakai sebagai
  favicon lewat `app/icon.svg` + metadata `icons` di layout, dan tampil di
  navbar, footer, halaman login/register, dan halaman verifikasi
  (komponen `components/Logo.tsx`). Nama brand: **UndanganKita**.
- **Login Google (OAuth 2.0)** — tombol “Masuk/Daftar dengan Google” di
  halaman login & register. Alur asli di `app/api/auth/google` →
  `app/api/auth/google/callback`: state nonce di cookie, tukar code ke
  token, ambil userinfo, find-or-create user berdasarkan email (otomatis
  terverifikasi, role user), lalu sesi yang sama seperti login password.
  Tanpa `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, tombol menampilkan
  halaman pemberitahuan ramah “Login Google belum dikonfigurasi”.
  Cara pasang kunci: Google Cloud Console → APIs & Services → Credentials →
  Create Credentials → OAuth client ID (Web application) → Authorized
  redirect URI: `{domain-live}/api/auth/google/callback` (dibuat dari
  origin request; `APP_URL` hanya override opsional) → salin Client ID &
  Secret ke `.env.local`. Nanti di mode Supabase, fitur ini setara dengan
  mengaktifkan provider Google di Supabase Auth.
- **Verifikasi email saat daftar** — registrasi membuat akun
  `emailVerified=false` + token (berlaku 24 jam) dan menampilkan halaman
  “Cek email kamu”. Login password untuk akun belum terverifikasi ditolak
  di backend (`403 EMAIL_NOT_VERIFIED`) dengan opsi kirim ulang tautan.
  Tautan dibuka lewat `/verify-email?token=...`. Pengiriman email ada di
  `lib/mail.ts` (`sendVerificationEmail`): bila `RESEND_API_KEY` terisi,
  email dikirim sungguhan via Resend; bila tidak, **mode demo** — tautan
  ditampilkan di UI berlabel jelas dan dicatat di log server.
  **Token verifikasi bersifat mandiri (self-contained):** payload
  pendaftaran ditandatangani HMAC (`lib/auth.ts`), dan tautannya dibangun
  dari origin request (`lib/origin.ts`) — bukan lagi dari `APP_URL`/
  localhost. Endpoint verifikasi memvalidasi tanda tangan token itu
  sendiri; bila record user belum ada di instance yang melayani (kasus
  beda instance serverless, DB demo per-instance di `/tmp`), akun
  terverifikasi dibuat langsung dari payload token. Alur daftar →
  verifikasi → login karena itu tahan berpindah instance di Vercel.
  `APP_URL` kini hanya override opsional.
- **Preview password** — semua field password (login & register) punya
  tombol mata (lihat/sembunyikan kata sandi) di `components/PasswordInput.tsx`.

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
- **Mode QRIS manual (`PAYMENT_MODE=qris`)**: jalur sementara selama aktivasi
  channel Midtrans masih menunggu persetujuan. Checkout TIDAK membuat
  transaksi Midtrans sama sekali (order ditandai gateway `qris-manual`).
  Halaman pembayaran menampilkan kode QR statis merchant (dari
  `PAYMENT_QR_IMAGE_URL`, atau file `public/payment-qr.png`), nominal persis
  yang harus ditransfer, dan nomor invoice untuk catatan transfer. Alurnya:
  pembeli scan & transfer → menekan **“Saya Sudah Bayar”** (lewat modal
  konfirmasi) → status order menjadi **Menunggu Konfirmasi**
  (`awaiting_confirmation`) → admin memeriksa mutasi, lalu menekan
  **“Tandai Lunas”** di `/admin/orders` — tombol itu memanggil
  `activateOrder()` yang sama (idempoten) sehingga undangan aktif persis
  seperti pembayaran otomatis. Undangan TIDAK aktif hanya dari klaim pembeli.
- **Tanpa `MIDTRANS_SERVER_KEY`**: halaman pembayaran menampilkan label jelas
  **“DEMO / SANDBOX-SIMULASI”**. Tombol bayar mensimulasikan pembayaran
  berhasil dan memanggil **fungsi aktivasi yang sama** (`lib/activate.ts`)
  dengan jalur webhook sungguhan. Aktivasi bersifat **idempoten** — satu
  pembayaran hanya mengaktifkan satu kali (PRD Business Rule #13).
- **Dengan kunci Midtrans**: checkout membuat transaksi Snap asli, user
  membayar di halaman Midtrans, dan aktivasi HANYA terjadi lewat
  `POST /api/payments/webhook` setelah **verifikasi signature**
  `sha512(order_id + status_code + gross_amount + secret)`. Notifikasi
  ditandatangani Midtrans dengan **Signature Secret Key**
  (`MIDTRANS_SIGNATURE_SECRET_KEY`); signature diterima bila cocok dengan
  kunci itu ATAU dengan Server Key (fallback masa transisi, sesuai panduan
  rotasi Midtrans). Server Key hanya dipakai membuat transaksi Snap.
  Environment (sandbox/produksi) **terdeteksi otomatis dari prefix Server
  Key**: `SB-Mid-server-…` → sandbox, `Mid-server-…` → produksi.
  `MIDTRANS_IS_PRODUCTION` tidak lagi wajib diatur (hanya fallback bila
  prefix tidak dikenali).

### Database
- Mode demo memakai store JSON server-side (`lib/store.ts`) agar seluruh alur
  bisa didemokan end-to-end tanpa project Supabase.
- `lib/supabase.ts` menyediakan klien Supabase yang aktif bila env terisi.
  Untuk produksi: buat project di supabase.com → jalankan
  `supabase/schema.sql` di SQL Editor (berisi semua tabel PRD §7 + catatan
  RLS anti-IDOR) → isi env → ganti implementasi `lib/store.ts` dengan query
  Supabase (tanda tangan `readDB/writeDB` adalah titik integrasinya).

## Menghubungkan Kunci Asli

Salin `.env.example` menjadi `.env.local`, lalu isi. Untuk mode QRIS manual
cukup atur `PAYMENT_MODE=qris` dan pasang gambar QRIS (`PAYMENT_QR_IMAGE_URL`
atau file `public/payment-qr.png`). Khusus Midtrans, tiga
nilai yang perlu diatur (di Vercel: Project Settings → Environment
Variables): `MIDTRANS_SERVER_KEY` (Server Key — untuk membuat transaksi
Snap), `MIDTRANS_CLIENT_KEY` / `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` (Client
Key), dan `MIDTRANS_SIGNATURE_SECRET_KEY` (Signature Secret Key — untuk
memverifikasi notifikasi pembayaran). Ketiganya dari Midtrans Dashboard →
Settings → Access Keys pada environment yang sama.

```
NEXT_PUBLIC_SUPABASE_URL=...            # Supabase > Settings > API
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
MIDTRANS_SERVER_KEY=SB-Mid-server-...   # Server Key (salah satu yang dibuat) — Midtrans Sandbox > Settings > Access Keys
MIDTRANS_CLIENT_KEY=SB-Mid-client-...   # Client Key (prefix SB- = sandbox; tanpa SB- = produksi —
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-...   #  environment terdeteksi otomatis dari prefix Server Key)
MIDTRANS_SIGNATURE_SECRET_KEY=...       # Signature Secret Key — hanya untuk verifikasi notifikasi/webhook
APP_URL=                               # opsional: override origin publik (default: dari request)
GOOGLE_CLIENT_ID=...                   # Google Cloud Console (OAuth client Web)
GOOGLE_CLIENT_SECRET=...
RESEND_API_KEY=...                      # opsional; tanpa ini verifikasi email mode demo
```

Untuk webhook lokal, arahkan Notification URL Midtrans ke
`{APP_URL}/api/payments/webhook` (gunakan tunnel seperti ngrok/cloudflared
saat pengujian lokal).

## Checklist Fitur vs Acceptance Criteria PRD §11

| # | Kriteria | Status |
|---|----------|--------|
| 1 | Registrasi & login user | ✅ (password di-hash scrypt, sesi via cookie httpOnly, verifikasi email wajib, login Google OAuth, preview password) |
| 2 | Pilih template dari katalog (cari + filter kategori) | ✅ 3 template seed: Elegan Gold, Minimal Putih, Rustic Botanical |
| 3 | Pilih paket durasi (30/90/180 hari) | ✅ Basic Rp49.000 · Standard Rp99.000 · Premium Rp149.000 |
| 4 | Melakukan pembayaran | ✅ Midtrans Snap bila kunci ada; QRIS manual (`PAYMENT_MODE=qris`: scan QR statis + “Saya Sudah Bayar” + konfirmasi admin); simulasi berlabel jelas bila tidak ada kunci |
| 5 | Pembayaran berhasil → undangan aktif otomatis | ✅ via `activateOrder()` idempoten (webhook, demo, & “Tandai Lunas” admin untuk QRIS manual) |
| 6 | Akses editor undangan milik sendiri | ✅ cek kepemilikan di server |
| 7 | Ubah konten & desain | ✅ mempelai, acara, love story, galeri, musik, amplop, warna, font |
| 8 | Preview & publikasi | ✅ preview privat + toggle publish |
| 9 | URL publik selama masa aktif | ✅ `/invitation/[slug]`: cover, countdown, RSVP, buku tamu, amplop, share WA |
| 10 | Edit terblokir setelah expired | ✅ API mengembalikan 403 (bukan hanya UI) |
| 11 | Akses publik terblokir setelah expired | ✅ halaman “Tidak Tersedia” |
| 12 | Perpanjangan masa aktif | ✅ aktif: ditambah dari expired_at lama; expired: dari waktu bayar; tercatat di `invitation_extensions` |
| 13 | Admin mengelola user, template, transaksi, undangan | ✅ dashboard admin bersidebar + CRUD penuh (lihat bagian Dashboard Admin) |
| 14 | User tidak bisa akses undangan user lain | ✅ 403/404 di halaman & API (anti-IDOR) |
| 15 | Riwayat transaksi & perubahan masa aktif | ✅ tabel orders/payments + invitation_extensions + activity_logs |

## Fase A + B — Pengembangan ala Whizz Invite

### Fase A — Konversi (coba dulu, bayar belakangan)

- **Draft gratis (try-first):** user yang login dapat membuat undangan
  berstatus `draft` dari template mana pun (tombol **Coba Gratis** di kartu
  katalog & halaman tema, `POST /api/invitations/draft`) TANPA membayar.
  Draft dapat diedit penuh di editor dan di-preview pemiliknya, tetapi
  halaman publiknya menampilkan “Undangan Belum Aktif”. Tombol **Aktifkan**
  di dashboard membuka checkout paket; pembayaran (demo/Midtrans)
  mengaktifkan draft ITU melalui `activateOrder()` dengan item order
  `kind: "activation"` (+ `invitationId`) — status menjadi `active`,
  `started_at`/`expired_at` dihitung dari paket, konten hasil editan
  dipertahankan, dan prosesnya idempoten. Alur beli langsung dan
  perpanjangan (`kind: "new" | "extension"`) tetap berjalan seperti semula.
- **Preview terpersonalisasi (“Pasang Nama Kalian”):** form nama pria &
  wanita di katalog dan halaman tema; tautan preview membawa
  `?pria=...&wanita=...` dan render preview mengganti nama + panggilan
  mempelai contoh dengan nama pengunjung.
- **Beranda ditata ulang** mengikuti urutan Whizz: Hero (CTA Coba Gratis) →
  Tema Pilihan → “Semua Sudah Termasuk” (grid fitur + label paket) → Cara
  Pesan 4 langkah → Testimoni (contoh pengguna demo, diberi label jujur) →
  Paket & Harga + **tabel perbandingan fitur per paket** → FAQ akordeon →
  CTA WhatsApp admin (seksi + tombol melayang). Nomor WA dari env
  **`NEXT_PUBLIC_ADMIN_WA`** (default placeholder `6281234567890`).

### Fase B — Fitur tamu & pemilik

- **Salin amplop digital:** setiap rekening/e-wallet di halaman publik
  punya tombol “Salin Nomor” dengan umpan balik “Tersalin!”.
- **Tambah ke Kalender:** tombol Google Calendar + unduh `.ics`
  (`GET /api/invitations/by-slug/[slug]/calendar?event=akad|resepsi`,
  hanya untuk undangan published+aktif) di kartu Akad & Resepsi.
- **Lacak pembuka:** halaman publik mencatat view (nama dari `?to=`,
  waktu, user-agent) ke koleksi `guest_views` via
  `POST /api/invitations/by-slug/[slug]/view`. Dashboard pemilik
  menampilkan total dibuka + daftar tamu bernama yang sudah membuka
  (terbaru 50) per undangan.
- **PIN privat:** pemilik memasang PIN 4–6 digit di editor. Tautan umum
  tanpa kunci menampilkan form PIN (konten TIDAK dirender server sebelum
  lolos); PIN benar memasang cookie akses HMAC 24 jam. Panel **Bagikan ke
  Tamu** di dashboard membuat tautan per-tamu `?to=Nama&k=<key>` — key
  adalah HMAC atas ID undangan (`lib/guest.ts`, rahasia dari
  `GUEST_KEY_SECRET`/`SESSION_SECRET`) sehingga tautan tamu melewati PIN.
- **Ucapan terima kasih:** toggle “Mode Terima Kasih” + pesan & foto di
  editor. Saat aktif, halaman publik menampilkan layar terima kasih
  menggantikan isi undangan, dengan tautan “Lihat Undangan”
  (`?lihat=undangan`) untuk tetap melihat undangan.
- **Layar Ucapan:** `/invitation/[slug]/layar` — layar fullscreen gelap
  untuk TV/proyektor yang menampilkan ucapan buku tamu bergantian dengan
  fade dan polling ±15 detik (`GET .../guestbooks`). Tombol “Buka Layar
  Ucapan” ada di dashboard pemilik.

Skema Supabase diperbarui mengikuti perubahan ini: status `draft`,
`order_items.kind = 'activation'`, kolom `pin`/`thank_you_*` di
`invitations`, dan tabel `guest_views` (lihat `supabase/schema.sql`,
termasuk blok `alter table` idempoten untuk database lama).

## Dashboard Admin (Sidebar + CRUD)

Area admin berada di `/admin` dengan **layout sidebar sendiri** (desktop:
sidebar kiri tetap; mobile: topbar + hamburger drawer) dan terpisah total
dari navbar/footer situs publik maupun dashboard user. Guard role admin
berlaku di `app/admin/layout.tsx` untuk semua halaman dan di helper
`lib/admin.ts` (`requireAdmin()`) untuk semua API: belum login → 401,
bukan admin → 403.

Menu sidebar:

| Menu | URL | Kemampuan |
|------|-----|-----------|
| Ringkasan | `/admin` | Statistik platform, transaksi & aktivitas terbaru |
| Undangan | `/admin/invitations` | Semua undangan: cari/filter status, nonaktifkan, aktifkan, +30 hari, publish/tarik publikasi, hapus permanen |
| Transaksi | `/admin/orders` | Filter status; verifikasi manual "Tandai Lunas" (memanggil `activateOrder()` yang sama seperti pembayaran sungguhan — idempoten), batalkan, refund |
| Pengguna | `/admin/users` | Cari; edit nama/telepon/role/status; nonaktifkan/aktifkan; hapus (soft-delete; diblokir untuk diri sendiri, admin terakhir, dan user yang masih punya undangan) |
| Template | `/admin/templates` | Tambah/edit template (kategori, deskripsi, thumbnail, fitur, warna, font); terbitkan/arsipkan; hapus hanya bila tidak dipakai undangan |
| Paket | `/admin/packages` | CRUD paket (nama, durasi, harga, fitur, status); hapus hanya bila belum dipakai order — perubahan langsung berlaku di katalog & checkout |
| Kategori | `/admin/categories` | CRUD kategori template; hapus diblokir bila masih dipakai template |
| Log Aktivitas | `/admin/logs` | Tabel read-only `activity_logs` dengan pagination; semua aksi admin di atas tercatat di sini |

Semua aksi yang mengubah data lewat UI admin wajib melewati **modal
konfirmasi kustom** (bukan `window.confirm`/`alert`), dan setiap mutasi
dicatat ke `activity_logs` oleh API route di bawah `/api/admin/**`.

Catatan mode demo tetap berlaku: di Vercel, data demo tersimpan di
`/tmp` per-instance sehingga bisa ter-reset saat cold start/redeploy —
perbaikan permanennya adalah migrasi ke Supabase (lihat bagian Supabase).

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
  mail.ts       # kirim email verifikasi (Resend bila ada kunci; mode demo bila tidak)
public/logo.svg # logo cincin bertaut (juga app/icon.svg untuk favicon)
supabase/schema.sql  # skema PostgreSQL lengkap (PRD §7) + catatan RLS
data/db.json    # data demo persisten (dibuat otomatis, jangan di-commit)
```

## Belum Termasuk (Fase 3+ PRD)

Notifikasi WhatsApp/email, kupon/promo, QR check-in tamu, video YouTube
di undangan, pustaka musik, multi-bahasa (EN/MS), Video Story, tema 3D
interaktif (Fase C ala Whizz), upload file langsung (saat ini URL media),
grafik pendapatan visual, dan migrasi data layer demo ke query Supabase
sungguhan. (Statistik pembuka undangan sudah tersedia sejak Fase B.)

<!-- Pemicu deployment baru 2026-12-01: aktivasi mode Supabase (env Production
     NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY sudah terpasang,
     skema app_state sudah dijalankan). -->
