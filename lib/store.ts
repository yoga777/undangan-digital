import fs from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "./password";
import { slugify } from "./format";
import type { DB, Invitation, InvitationContent, InvitationGuest } from "./types";

export { formatRupiah, formatDateID, slugify } from "./format";

// ---------------------------------------------------------------------------
// Data layer — tiga backend, dipilih otomatis dari env (urutan prioritas):
//
// 1. MODE NEON (produksi, prioritas): bila DATABASE_URL (atau
//    NEON_DATABASE_URL / POSTGRES_URL dari integrasi Vercel-Neon) terisi,
//    seluruh DB disimpan sebagai SATU baris JSONB pada tabel app_state
//    (id = 1) dan diakses lewat koneksi Postgres langsung
//    (@neondatabase/serverless). Tabel dibuat otomatis bila belum ada.
//    Alasan pindah dari Supabase: project Supabase Free bisa di-pause setelah
//    ±7 hari sepi (harus di-Resume manual dari dashboard), sedangkan Neon
//    hanya scale-to-zero dan bangun sendiri pada query berikutnya.
//    IMPOR SATU KALI: bila baris Neon masih kosong dan Supabase
//    terkonfigurasi, state dibaca dari Supabase lalu disalin ke Neon
//    (insert-if-absent — tidak pernah menimpa baris Neon yang sudah berisi),
//    supaya data produksi ikut pindah, bukan mulai dari seed.
//
// 2. MODE SUPABASE (fallback): bila NEXT_PUBLIC_SUPABASE_URL dan
//    SUPABASE_SERVICE_ROLE_KEY terisi, seluruh DB disimpan sebagai SATU
//    baris JSONB pada tabel public.app_state (id = 1) dan diakses lewat
//    REST PostgREST. Ini perbaikan permanen untuk bug "data hilang antar
//    request" di Vercel: filesystem serverless bersifat per-instance,
//    sedangkan backend terpusat terbaca konsisten antar-request.
//    Catatan: konkurensi bersifat last-write-wins (satu dokumen JSON).
//
// 3. MODE FILE (demo/lokal): tanpa env database, data disimpan di file JSON
//    lokal (app/data/db.json; di Vercel disalin ke /tmp) seperti sebelumnya.
//    Di Vercel mode ini TIDAK persisten antar-instance — isi env database
//    untuk pemakaian nyata.
//
// ANTI SPLIT-BRAIN: backend yang terpilih tapi GAGAL diakses selalu
// melempar error — tidak pernah diam-diam jatuh ke backend lain di tengah
// jalan, agar data tidak terbelah dua.
//
// readDB/writeDB (async) adalah satu-satunya titik integrasi pemanggil.
// ---------------------------------------------------------------------------

const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_FILE = path.join(DATA_DIR, "db.json");
const TMP_DB_FILE = "/tmp/undangan-db.json";

// Di Vercel (serverless) filesystem project bersifat read-only/ephemeral.
// Bila env VERCEL terdeteksi — atau direktori data lokal tidak bisa ditulis —
// DB demo disalin dari seed bawaan (data/db.json yang ter-commit) ke
// /tmp/undangan-db.json pada pemakaian pertama, lalu dibaca/ditulis di sana.
// Konsekuensi mode file di Vercel: data bisa ter-reset saat cold start /
// redeploy dan tidak konsisten antar-instance. Perbaikan permanennya adalah
// mode Supabase di atas (otomatis aktif bila env Supabase terisi).
let resolvedDbFile: string | null = null;
function resolveDbFile(): string {
  if (resolvedDbFile) return resolvedDbFile;
  const useTmp = (() => {
    if (process.env.VERCEL) return true;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.accessSync(DATA_DIR, fs.constants.W_OK);
      return false;
    } catch {
      return true;
    }
  })();
  if (useTmp) {
    try {
      if (!fs.existsSync(TMP_DB_FILE) && fs.existsSync(LOCAL_DB_FILE)) {
        fs.copyFileSync(LOCAL_DB_FILE, TMP_DB_FILE);
      }
    } catch (e) {
      console.error("Gagal menyalin seed DB ke /tmp:", e);
    }
    resolvedDbFile = TMP_DB_FILE;
  } else {
    resolvedDbFile = LOCAL_DB_FILE;
  }
  return resolvedDbFile;
}

declare global {
  // eslint-disable-next-line no-var
  var __weddingDB: DB | undefined;
}

// --- Backend Neon (Postgres langsung) ---------------------------------------

// Integrasi Vercel–Neon membuat env TERKUNCI dengan nama BERPREFIKS
// (mis. UNDANGANKITA_DATABASE_URL dan UNDANGANKITA_DATABASE_URL_UNPOOLED)
// yang tidak bisa diganti nama — jadi selain nama polos, pindai juga env
// berakhiran _DATABASE_URL. Urutan kandidat: DATABASE_URL →
// *_DATABASE_URL (bukan *_DATABASE_URL_UNPOOLED, terurut nama) →
// NEON_DATABASE_URL → POSTGRES_URL. Dari kandidat itu dipilih yang
// pertama yang host-nya BUKAN supabase.com: integrasi Supabase lama
// meninggalkan POSTGRES_URL berisi string pooler Supabase, dan string itu
// tidak boleh terbaca sebagai URL Neon (driver Neon gagal total:
// "fetch failed / ENOTFOUND api.pooler.supabase.com"). Nilai yang tidak
// ter-parse sebagai URL dianggap bukan Supabase; bila semua kandidat
// ber-host Supabase, kandidat pertama dipakai apa adanya.
function resolveNeonUrl(): string {
  const env = process.env;
  const prefixed = Object.keys(env)
    .filter(
      (k) =>
        k.endsWith("_DATABASE_URL") &&
        !k.endsWith("_DATABASE_URL_UNPOOLED") &&
        k !== "DATABASE_URL" &&
        k !== "NEON_DATABASE_URL"
    )
    .sort();
  const candidates = [
    env.DATABASE_URL,
    ...prefixed.map((k) => env[k]),
    env.NEON_DATABASE_URL,
    env.POSTGRES_URL,
  ].filter((v): v is string => Boolean(v && v.trim()));
  if (candidates.length === 0) return "";
  const isSupabaseHost = (raw: string): boolean => {
    try {
      return new URL(raw).hostname.includes("supabase.com");
    } catch {
      return false;
    }
  };
  return candidates.find((c) => !isSupabaseHost(c)) ?? candidates[0];
}

const DATABASE_URL = resolveNeonUrl();

function useNeon(): boolean {
  return Boolean(DATABASE_URL);
}

function neonSql() {
  return neon(DATABASE_URL);
}

// Pembuatan tabel dijanjikan sekali per proses (pola yang sama seperti
// TimelineIT). Kegagalan di sini menjalar sebagai error ke pemanggil —
// tidak pernah memicu fallback diam-diam ke backend lain.
let neonTableReady: Promise<void> | null = null;
async function neonEnsureTable(): Promise<void> {
  if (!neonTableReady) {
    neonTableReady = (async () => {
      await neonSql().query(
        "create table if not exists app_state (id int primary key, state jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now())"
      );
    })();
  }
  await neonTableReady;
}

// Baca baris state mentah dari Neon; null bila barisnya belum ada.
async function neonLoadRaw(): Promise<DB | null> {
  await neonEnsureTable();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: any = await neonSql().query("select state from app_state where id = 1");
  if (!rows || rows.length === 0) return null;
  const s = rows[0].state as unknown;
  if (s == null) return null;
  return (typeof s === "string" ? JSON.parse(s) : s) as DB;
}

async function writeDBToNeon(db: DB): Promise<void> {
  try {
    await neonEnsureTable();
    await neonSql().query(
      "insert into app_state (id, state, updated_at) values (1, $1::jsonb, now()) on conflict (id) do update set state = excluded.state, updated_at = now()",
      [JSON.stringify(db)]
    );
  } catch (e) {
    throw new Error(
      `Gagal menulis state aplikasi ke Neon: ${e instanceof Error ? e.message : String(e)}`
    );
  }
}

// Khusus impor satu kali: insert HANYA bila baris belum ada — baris Neon
// yang sudah berisi data tidak akan pernah ditimpa oleh impor.
async function neonInsertIfAbsent(db: DB): Promise<void> {
  await neonEnsureTable();
  await neonSql().query(
    "insert into app_state (id, state, updated_at) values (1, $1::jsonb, now()) on conflict (id) do nothing",
    [JSON.stringify(db)]
  );
}

// Impor satu kali dijanjikan sekali per proses agar request pertama yang
// bersamaan tidak membaca Supabase berkali-kali.
let neonImportPromise: Promise<DB> | null = null;

async function readDBFromNeon(): Promise<DB> {
  let raw: DB | null;
  try {
    raw = await neonLoadRaw();
  } catch (e) {
    // Anti split-brain: Neon terkonfigurasi tapi gagal dibaca → lempar,
    // JANGAN diam-diam jatuh ke Supabase/file.
    throw new Error(
      `Gagal membaca state aplikasi dari Neon: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  if (raw) {
    const db = normalizeDB(raw);
    globalThis.__weddingDB = db;
    return db;
  }
  // Baris Neon masih kosong → impor satu kali dari Supabase (bila
  // terkonfigurasi) agar data produksi ikut pindah; bila tidak, seed.
  if (!neonImportPromise) {
    neonImportPromise = (async () => {
      let db: DB;
      if (useSupabase()) {
        // readDBFromSupabase melempar bila Supabase gagal — impor data yang
        // tidak terbaca tidak boleh dipaksakan.
        db = await readDBFromSupabase();
        console.log(
          "[store] Neon masih kosong — state aplikasi diimpor satu kali dari Supabase ke Neon."
        );
      } else {
        db = normalizeDB(seedDB());
        console.log(
          "[store] Neon masih kosong dan Supabase tidak terkonfigurasi — Neon diinisialisasi dari seed bawaan."
        );
      }
      await neonInsertIfAbsent(db);
      globalThis.__weddingDB = db;
      return db;
    })();
    // Kegagalan impor tidak mengunci proses selamanya: request yang sedang
    // berjalan tetap menerima error, request berikutnya boleh mencoba lagi.
    neonImportPromise.catch(() => {
      neonImportPromise = null;
    });
  }
  return neonImportPromise;
}

// --- Backend Supabase (REST PostgREST) --------------------------------------

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

function useSupabase(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function readDBFromSupabase(): Promise<DB> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?id=eq.1&select=data`, {
      headers: supabaseHeaders(),
      cache: "no-store",
    });
  } catch (e) {
    // Sengaja dilempar (bukan fallback ke file) agar tidak terjadi
    // split-brain: sebagian data di Supabase, sebagian di file lokal.
    throw new Error(
      `Gagal membaca state aplikasi dari Supabase (jaringan): ${e instanceof Error ? e.message : String(e)}`
    );
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gagal membaca state aplikasi dari Supabase: HTTP ${res.status} ${detail}`.trim());
  }
  const rows = (await res.json()) as { data: DB }[];
  if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
    const db = normalizeDB(rows[0].data);
    globalThis.__weddingDB = db;
    return db;
  }
  // Baris app_state belum ada — inisialisasi dari seed bawaan lalu simpan.
  const db = normalizeDB(seedDB());
  await writeDBToSupabase(db);
  globalThis.__weddingDB = db;
  return db;
}

async function writeDBToSupabase(db: DB): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/app_state`, {
      method: "POST",
      headers: supabaseHeaders({ Prefer: "resolution=merge-duplicates" }),
      body: JSON.stringify({ id: 1, data: db, updated_at: new Date().toISOString() }),
    });
  } catch (e) {
    throw new Error(
      `Gagal menulis state aplikasi ke Supabase (jaringan): ${e instanceof Error ? e.message : String(e)}`
    );
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gagal menulis state aplikasi ke Supabase: HTTP ${res.status} ${detail}`.trim());
  }
}

// Fase C — kode check-in tamu: 6 karakter kapital (huruf + angka, tanpa
// karakter ambigu), unik di dalam satu undangan.
export function generateGuestCode(existing: string[] = []): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!existing.includes(code)) return code;
  }
  return "TAMU" + Math.random().toString(36).slice(2, 4).toUpperCase();
}

// Tamu contoh untuk undangan demo andi-sinta (dipakai seed & normalisasi DB lama).
function demoGuests(nowIso: string): InvitationGuest[] {
  const codes: string[] = [];
  const mk = (name: string, group: string, checkedInAt: string | null) => {
    const code = generateGuestCode(codes);
    codes.push(code);
    return {
      id: "guest-seed-" + codes.length,
      invitationId: "inv-demo-published",
      name,
      group,
      code,
      checkedInAt,
      createdAt: nowIso,
    } satisfies InvitationGuest;
  };
  return [
    mk("Budi Santoso", "Teman Kantor", null),
    mk("Sari Wulandari", "Teman Kampus", null),
    mk("Keluarga Besar Hartono", "Keluarga Mempelai Pria", nowIso),
    mk("Rizky Pratama", "Teman SMA", null),
  ];
}

function seedDB(): DB {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const plusDays = (base: Date, days: number) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  };

  const demoContent = {
    groomName: "Andi Pratama, S.T.",
    groomNickname: "Andi",
    groomFather: "Bapak H. Bambang Sutrisno",
    groomMother: "Ibu Hj. Ratna Sari",
    groomPhoto:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80",
    brideName: "Sinta Maharani, S.E.",
    brideNickname: "Sinta",
    brideFather: "Bapak Drs. Agus Wijaya",
    brideMother: "Ibu Dra. Sri Wahyuni",
    bridePhoto:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80",
    openingText:
      "Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.",
    akadDate: "2027-02-13",
    akadTime: "08.00 – 10.00 WIB",
    akadVenue: "Masjid Agung Al-Azhar",
    akadAddress: "Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan",
    akadMapsUrl: "https://maps.google.com/?q=Masjid+Agung+Al-Azhar+Jakarta",
    receptionDate: "2027-02-14",
    receptionTime: "11.00 – 13.00 WIB",
    receptionVenue: "The Ritz-Carlton Ballroom",
    receptionAddress: "Jl. DR. Ide Anak Agung Gde Agung, Jakarta Selatan",
    receptionMapsUrl: "https://maps.google.com/?q=The+Ritz-Carlton+Jakarta",
    loveStory: [
      {
        title: "Pertama Bertemu",
        date: "2019",
        text: "Kami bertemu di sebuah acara kampus. Percakapan sederhana tentang kopi berubah menjadi obrolan yang tidak ingin kami akhiri.",
      },
      {
        title: "Menjalin Komitmen",
        date: "2022",
        text: "Setelah saling mengenal keluarga, kami memutuskan untuk melangkah ke jenjang yang lebih serius.",
      },
      {
        title: "Lamaran",
        date: "2026",
        text: "Di hadapan kedua keluarga, Andi melamar Sinta. Dengan penuh haru, lamaran itu diterima.",
      },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80",
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80",
      "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=800&q=80",
      "https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?w=800&q=80",
    ],
    musicUrl: "",
    youtubeUrl: "",
    musicRequest: "",
    bankAccounts: [
      { bank: "BCA", number: "1234567890", holder: "Andi Pratama" },
      { bank: "Mandiri", number: "0987654321", holder: "Sinta Maharani" },
    ],
  };

  const db: DB = {
    users: [
      {
        id: "user-admin",
        name: "Admin Platform",
        email: "admin@demo.id",
        phone: "081200000001",
        passwordHash: hashPassword("admin123"),
        role: "admin",
        status: "active",
        emailVerified: true,
        verifyToken: null,
        verifyTokenExpiresAt: null,
        createdAt: iso(now),
      },
      {
        id: "user-demo",
        name: "Andi Pratama",
        email: "user@demo.id",
        phone: "081200000002",
        passwordHash: hashPassword("user123"),
        role: "user",
        status: "active",
        emailVerified: true,
        verifyToken: null,
        verifyTokenExpiresAt: null,
        createdAt: iso(now),
      },
    ],
    sessions: [],
    categories: [
      { id: "cat-elegan", name: "Elegan", description: "Nuansa mewah dan klasik", status: "active" },
      { id: "cat-minimal", name: "Minimalis", description: "Bersih, modern, dan ringan", status: "active" },
      { id: "cat-rustic", name: "Rustic & Alam", description: "Hangat dengan sentuhan botanical", status: "active" },
    ],
    templates: [
      {
        id: "tpl-elegan-gold",
        categoryId: "cat-elegan",
        name: "Elegan Gold",
        slug: "elegan-gold",
        description:
          "Desain klasik dengan aksen emas, tipografi serif mewah, dan ornamen sudut yang anggun. Cocok untuk resepsi formal.",
        thumbnail:
          "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80",
        features: ["Cover amplop digital", "Galeri foto", "Love story", "RSVP & buku tamu", "Musik latar"],
        config: {
          primaryColor: "#B08D57",
          secondaryColor: "#3E362E",
          backgroundColor: "#FAF6EF",
          textColor: "#2B2622",
          displayFont: "Playfair Display",
          bodyFont: "Poppins",
          layout: "klasik",
          accentLabel: "Emas Klasik",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-minimal-putih",
        categoryId: "cat-minimal",
        name: "Minimal Putih",
        slug: "minimal-putih",
        description:
          "Tampilan bersih serba putih dengan ruang lega dan tipografi modern. Fokus penuh pada foto dan cerita kalian.",
        thumbnail:
          "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80",
        features: ["Cover amplop digital", "Galeri foto", "RSVP & buku tamu", "Countdown"],
        config: {
          primaryColor: "#4A4A48",
          secondaryColor: "#8A8A86",
          backgroundColor: "#FFFFFF",
          textColor: "#262624",
          displayFont: "Montserrat",
          bodyFont: "Inter",
          layout: "modern",
          accentLabel: "Putih Bersih",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-rustic-botanical",
        categoryId: "cat-rustic",
        name: "Rustic Botanical",
        slug: "rustic-botanical",
        description:
          "Nuansa alam dengan aksen hijau sage dan ilustrasi daun. Hangat dan bersahaja untuk pernikahan outdoor maupun intimate.",
        thumbnail:
          "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=800&q=80",
        features: ["Cover amplop digital", "Galeri foto", "Love story", "Amplop digital", "Musik latar"],
        config: {
          primaryColor: "#7D8C74",
          secondaryColor: "#5C6656",
          backgroundColor: "#F5F3EC",
          textColor: "#2F332C",
          displayFont: "Great Vibes",
          bodyFont: "Quicksand",
          layout: "botanikal",
          accentLabel: "Sage Botanical",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-royal-navy",
        categoryId: "cat-elegan",
        name: "Royal Navy",
        slug: "royal-navy",
        description:
          "Biru navy pekat dengan tata letak klasik berbingkai ganda — tenang, berwibawa, dan terasa royal. Pilihan aman untuk resepsi malam yang formal dan megah.",
        thumbnail:
          "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=800&q=80",
        features: ["Cover amplop digital", "Countdown", "Galeri foto", "RSVP & buku tamu", "QR check-in"],
        config: {
          primaryColor: "#2C4A73",
          secondaryColor: "#8FA6C4",
          backgroundColor: "#F4F6FA",
          textColor: "#1E2A3A",
          displayFont: "Playfair Display",
          bodyFont: "Poppins",
          layout: "klasik",
          accentLabel: "Biru Royal",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-jawa-klasik",
        categoryId: "cat-elegan",
        name: "Jawa Klasik",
        slug: "jawa-klasik",
        description:
          "Cokelat sogan yang hangat dipadu serif klasik — menghormati pakem pernikahan adat Jawa yang sakral dan teduh, tanpa kehilangan kesan mewah.",
        thumbnail:
          "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&q=80",
        features: ["Cover amplop digital", "Love story", "Musik latar", "Amplop digital", "Multi-bahasa"],
        config: {
          primaryColor: "#6E3B26",
          secondaryColor: "#A97C50",
          backgroundColor: "#FAF3EA",
          textColor: "#33241C",
          displayFont: "Cormorant Garamond",
          bodyFont: "Poppins",
          layout: "klasik",
          accentLabel: "Sogan Jawa",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-monokrom-hitam",
        categoryId: "cat-minimal",
        name: "Monokrom Hitam",
        slug: "monokrom-hitam",
        description:
          "Hitam-putih tegas tanpa ornamen: tipografi sans besar, garis tipis, dan foto yang bicara sendiri. Untuk pasangan yang percaya less is more.",
        thumbnail:
          "https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=800&q=80",
        features: ["Galeri foto", "Countdown", "RSVP & buku tamu", "Cover amplop digital"],
        config: {
          primaryColor: "#1C1C1E",
          secondaryColor: "#9A9AA0",
          backgroundColor: "#FAFAFA",
          textColor: "#141416",
          displayFont: "Montserrat",
          bodyFont: "Inter",
          layout: "modern",
          accentLabel: "Hitam Monokrom",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-lavender-modern",
        categoryId: "cat-minimal",
        name: "Lavender Modern",
        slug: "lavender-modern",
        description:
          "Ungu lavender lembut dalam layout modern rata kiri yang lapang. Manis tanpa berlebihan — terasa segar, ringan, dan kekinian.",
        thumbnail:
          "https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=800&q=80",
        features: ["Cover amplop digital", "Galeri foto", "Multi-bahasa", "RSVP & buku tamu", "Countdown"],
        config: {
          primaryColor: "#7C6AAE",
          secondaryColor: "#B3A6D6",
          backgroundColor: "#FAF9FC",
          textColor: "#2E2A3A",
          displayFont: "Montserrat",
          bodyFont: "Inter",
          layout: "modern",
          accentLabel: "Lavender Lembut",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-blush-romantis",
        categoryId: "cat-rustic",
        name: "Blush Romantis",
        slug: "blush-romantis",
        description:
          "Merah muda debu dengan huruf script mengalir dan sudut membulat lembut — romantis seperti surat cinta. Pas untuk intimate wedding yang hangat dan personal.",
        thumbnail:
          "https://images.unsplash.com/photo-1525772764200-be829a350797?w=800&q=80",
        features: ["Love story", "Cover amplop digital", "Galeri foto", "Musik latar", "Amplop digital"],
        config: {
          primaryColor: "#B76E79",
          secondaryColor: "#D9A5A0",
          backgroundColor: "#FBF4F1",
          textColor: "#3A2A2A",
          displayFont: "Great Vibes",
          bodyFont: "Quicksand",
          layout: "botanikal",
          accentLabel: "Merah Muda Debu",
        },
        status: "published",
        createdAt: iso(now),
      },
      {
        id: "tpl-terracotta-tropis",
        categoryId: "cat-rustic",
        name: "Terracotta Tropis",
        slug: "terracotta-tropis",
        description:
          "Oranye tanah liat yang hangat dengan script ceria Dancing Script dan tekstur titik halus. Pilihan berani untuk pesta kebun dan pernikahan tropis di ruang terbuka.",
        thumbnail:
          "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=800&q=80",
        features: ["Galeri foto", "QR check-in", "Cover amplop digital", "Countdown", "Musik latar"],
        config: {
          primaryColor: "#B56545",
          secondaryColor: "#D9A066",
          backgroundColor: "#FAF5EE",
          textColor: "#38291F",
          displayFont: "Dancing Script",
          bodyFont: "Quicksand",
          layout: "botanikal",
          accentLabel: "Terracotta Hangat",
        },
        status: "published",
        createdAt: iso(now),
      },
    ],
    packages: [
      {
        id: "pkg-basic",
        name: "Basic",
        description: "Akses undangan selama 30 hari",
        durationDays: 30,
        price: 49000,
        features: ["1 undangan", "Semua fitur editor", "RSVP & buku tamu"],
        status: "active",
      },
      {
        id: "pkg-standard",
        name: "Standard",
        description: "Akses undangan selama 90 hari",
        durationDays: 90,
        price: 99000,
        features: ["1 undangan", "Semua fitur editor", "RSVP & buku tamu", "Amplop digital"],
        status: "active",
      },
      {
        id: "pkg-premium",
        name: "Premium",
        description: "Akses undangan selama 180 hari",
        durationDays: 180,
        price: 149000,
        features: ["1 undangan", "Semua fitur editor", "RSVP & buku tamu", "Amplop digital", "Musik latar"],
        status: "active",
      },
    ],
    orders: [],
    payments: [],
    invitations: [
      {
        id: "inv-demo-published",
        userId: "user-demo",
        templateId: "tpl-elegan-gold",
        orderItemId: null,
        name: "Undangan Andi & Sinta",
        slug: "andi-sinta",
        status: "active",
        published: true,
        startedAt: iso(now),
        expiredAt: iso(plusDays(now, 120)),
        pin: null,
        thankYouEnabled: false,
        thankYouMessage: "",
        thankYouPhoto: "",
        content: demoContent,
        design: { primaryColor: "#B08D57", displayFont: "Playfair Display", language: "id" },
        createdAt: iso(now),
        updatedAt: iso(now),
      },
      {
        id: "inv-demo-expired",
        userId: "user-demo",
        templateId: "tpl-minimal-putih",
        orderItemId: null,
        name: "Undangan Budi & Rina (Contoh Expired)",
        slug: "budi-rina",
        status: "expired",
        published: true,
        startedAt: iso(plusDays(now, -100)),
        expiredAt: iso(plusDays(now, -10)),
        pin: null,
        thankYouEnabled: false,
        thankYouMessage: "",
        thankYouPhoto: "",
        content: {
          ...demoContent,
          groomName: "Budi Santoso",
          groomNickname: "Budi",
          brideName: "Rina Amelia",
          brideNickname: "Rina",
        },
        design: { primaryColor: "#4A4A48", displayFont: "Montserrat", language: "id" },
        createdAt: iso(plusDays(now, -100)),
        updatedAt: iso(plusDays(now, -10)),
      },
    ],
    rsvps: [
      {
        id: "rsvp-seed-1",
        invitationId: "inv-demo-published",
        guestName: "Keluarga Besar Sutrisno",
        attendanceStatus: "hadir",
        guestCount: 2,
        message: "Selamat Andi & Sinta! Semoga lancar sampai hari H.",
        createdAt: iso(now),
      },
    ],
    guestbooks: [
      {
        id: "gb-seed-1",
        invitationId: "inv-demo-published",
        guestName: "Dewi Lestari",
        message: "Barakallah! Semoga menjadi keluarga sakinah mawaddah warahmah.",
        status: "visible",
        createdAt: iso(now),
      },
    ],
    extensions: [],
    guestViews: [],
    guests: demoGuests(iso(now)),
    activityLogs: [],
    settings: { platform_name: "UndanganKita", demo_mode: "true" },
  };
  return db;
}

// Migrasi ringan untuk data lama (dari file JSON maupun baris app_state):
// field yang ditambahkan pada fase-fase berikutnya diisi nilai default agar
// kode pemanggil tidak pernah menjumpai undefined.
function normalizeDB(parsed: DB): DB {
  // User lama (sebelum fitur verifikasi email) dianggap sudah terverifikasi
  // agar tidak terkunci.
  for (const u of parsed.users ?? []) {
    if (typeof u.emailVerified !== "boolean") u.emailVerified = true;
    if (u.verifyToken === undefined) u.verifyToken = null;
    if (u.verifyTokenExpiresAt === undefined) u.verifyTokenExpiresAt = null;
  }
  // Fase A+B: field undangan baru + koleksi guestViews.
  // Fase C: video YouTube, request lagu, bahasa undangan.
  for (const inv of parsed.invitations ?? []) {
    if (inv.pin === undefined) inv.pin = null;
    if (typeof inv.thankYouEnabled !== "boolean") inv.thankYouEnabled = false;
    if (inv.thankYouMessage === undefined) inv.thankYouMessage = "";
    if (inv.thankYouPhoto === undefined) inv.thankYouPhoto = "";
    if (!inv.content) inv.content = emptyInvitationContent();
    if (inv.content.youtubeUrl === undefined) inv.content.youtubeUrl = "";
    if (inv.content.musicRequest === undefined) inv.content.musicRequest = "";
    if (!inv.design) inv.design = { primaryColor: "#B08D57", displayFont: "Playfair Display", language: "id" };
    if (!["id", "en", "ms"].includes(inv.design.language)) inv.design.language = "id";
  }
  // Tema ber-layout: config template lama (sebelum ada layout/bodyFont)
  // dilengkapi dari slug template agar renderer tidak menjumpai undefined.
  const LAYOUT_BY_SLUG: Record<string, { layout: "klasik" | "modern" | "botanikal"; bodyFont: string }> = {
    "elegan-gold": { layout: "klasik", bodyFont: "Poppins" },
    "minimal-putih": { layout: "modern", bodyFont: "Inter" },
    "rustic-botanical": { layout: "botanikal", bodyFont: "Quicksand" },
  };
  for (const tpl of parsed.templates ?? []) {
    const guess = LAYOUT_BY_SLUG[tpl.slug] ?? { layout: "klasik" as const, bodyFont: "Poppins" };
    if (!tpl.config.layout) tpl.config.layout = guess.layout;
    if (!tpl.config.bodyFont) tpl.config.bodyFont = guess.bodyFont;
  }
  if (!Array.isArray(parsed.guestViews)) parsed.guestViews = [];
  // Fase C: koleksi tamu check-in. DB lama yang belum punya koleksi ini
  // diisi tamu contoh untuk undangan demo.
  if (!Array.isArray(parsed.guests)) {
    parsed.guests = parsed.invitations?.some((i) => i.id === "inv-demo-published")
      ? demoGuests(new Date().toISOString())
      : [];
  }
  return parsed;
}

export async function readDB(): Promise<DB> {
  if (useNeon()) return readDBFromNeon();
  if (useSupabase()) return readDBFromSupabase();
  // Mode file: perilaku persis seperti sebelumnya (cache per-proses + file).
  if (globalThis.__weddingDB) return globalThis.__weddingDB;
  const DB_FILE = resolveDbFile();
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(raw) as DB;
      globalThis.__weddingDB = normalizeDB(parsed);
      return globalThis.__weddingDB;
    }
  } catch {
    // file korup -> reseed
  }
  const db = seedDB();
  globalThis.__weddingDB = db;
  await writeDB(db);
  return db;
}

export async function writeDB(db: DB): Promise<void> {
  globalThis.__weddingDB = db;
  if (useNeon()) {
    await writeDBToNeon(db);
    return;
  }
  if (useSupabase()) {
    await writeDBToSupabase(db);
    return;
  }
  const DB_FILE = resolveDbFile();
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Gagal menulis DB demo:", e);
  }
}

export function logActivity(
  db: DB,
  userId: string | null,
  action: string,
  module: string,
  referenceId: string | null,
  description: string
): void {
  db.activityLogs.unshift({
    id: "log-" + Math.random().toString(36).slice(2, 10),
    userId,
    action,
    module,
    referenceId,
    description,
    createdAt: new Date().toISOString(),
  });
  db.activityLogs = db.activityLogs.slice(0, 500);
}

// Status efektif: undangan "active" yang expired_at-nya sudah lewat dianggap expired.
export function effectiveStatus(inv: Invitation): Invitation["status"] {
  if (inv.status === "active" && inv.expiredAt && new Date(inv.expiredAt) < new Date()) {
    return "expired";
  }
  return inv.status;
}

// Draft gratis (Fase A) boleh diedit penuh; publiknya tetap terkunci sampai
// diaktifkan lewat pembayaran. Undangan aktif juga boleh diedit.
export function isEditable(inv: Invitation): boolean {
  const s = effectiveStatus(inv);
  return s === "active" || s === "draft";
}

/** Konten kosong awal untuk undangan baru (pembelian & draft gratis). */
export function emptyInvitationContent(): InvitationContent {
  return {
    groomName: "",
    groomNickname: "",
    groomFather: "",
    groomMother: "",
    groomPhoto: "",
    brideName: "",
    brideNickname: "",
    brideFather: "",
    brideMother: "",
    bridePhoto: "",
    openingText:
      "Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.",
    akadDate: "",
    akadTime: "",
    akadVenue: "",
    akadAddress: "",
    akadMapsUrl: "",
    receptionDate: "",
    receptionTime: "",
    receptionVenue: "",
    receptionAddress: "",
    receptionMapsUrl: "",
    loveStory: [],
    gallery: [],
    musicUrl: "",
    youtubeUrl: "",
    musicRequest: "",
    bankAccounts: [],
  };
}

export function isPubliclyVisible(inv: Invitation): boolean {
  return inv.published && effectiveStatus(inv) === "active";
}


