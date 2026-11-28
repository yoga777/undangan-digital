import fs from "fs";
import path from "path";
import { hashPassword } from "./password";
import { slugify } from "./format";
import type { DB, Invitation, InvitationContent, InvitationGuest } from "./types";

export { formatRupiah, formatDateID, slugify } from "./format";

// ---------------------------------------------------------------------------
// Data layer MODE DEMO.
// Tanpa kredensial Supabase, seluruh data disimpan di file JSON lokal
// (app/data/db.json) agar alur register -> beli -> bayar -> aktivasi ->
// edit -> publish -> halaman publik bisa didemokan end-to-end.
// Untuk produksi, ganti implementasi fungsi di file ini dengan query
// Supabase (lihat lib/supabase.ts dan supabase/schema.sql) — tanda tangan
// fungsi readDB/writeDB adalah satu-satunya titik integrasi.
// ---------------------------------------------------------------------------

const DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_FILE = path.join(DATA_DIR, "db.json");
const TMP_DB_FILE = "/tmp/undangan-db.json";

// Di Vercel (serverless) filesystem project bersifat read-only/ephemeral.
// Bila env VERCEL terdeteksi — atau direktori data lokal tidak bisa ditulis —
// DB demo disalin dari seed bawaan (data/db.json yang ter-commit) ke
// /tmp/undangan-db.json pada pemakaian pertama, lalu dibaca/ditulis di sana.
// Konsekuensi mode demo di Vercel: data bisa ter-reset saat cold start /
// redeploy. Perbaikan permanennya adalah migrasi ke Supabase (lihat README).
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
          displayFont: "Cormorant Garamond",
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
          accentLabel: "Sage Botanical",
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
        design: { primaryColor: "#4A4A48", displayFont: "Cormorant Garamond", language: "id" },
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

export function readDB(): DB {
  if (globalThis.__weddingDB) return globalThis.__weddingDB;
  const DB_FILE = resolveDbFile();
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(raw) as DB;
      // Migrasi ringan: user lama (db.json sebelum fitur verifikasi email)
      // dianggap sudah terverifikasi agar tidak terkunci.
      for (const u of parsed.users ?? []) {
        if (typeof u.emailVerified !== "boolean") u.emailVerified = true;
        if (u.verifyToken === undefined) u.verifyToken = null;
        if (u.verifyTokenExpiresAt === undefined) u.verifyTokenExpiresAt = null;
      }
      // Migrasi ringan Fase A+B: field undangan baru + koleksi guestViews.
      for (const inv of parsed.invitations ?? []) {
        if (inv.pin === undefined) inv.pin = null;
        if (typeof inv.thankYouEnabled !== "boolean") inv.thankYouEnabled = false;
        if (inv.thankYouMessage === undefined) inv.thankYouMessage = "";
        if (inv.thankYouPhoto === undefined) inv.thankYouPhoto = "";
        // Migrasi ringan Fase C: video YouTube, request lagu, bahasa undangan.
        if (!inv.content) inv.content = emptyInvitationContent();
        if (inv.content.youtubeUrl === undefined) inv.content.youtubeUrl = "";
        if (inv.content.musicRequest === undefined) inv.content.musicRequest = "";
        if (!inv.design) inv.design = { primaryColor: "#B08D57", displayFont: "Playfair Display", language: "id" };
        if (!["id", "en", "ms"].includes(inv.design.language)) inv.design.language = "id";
      }
      if (!Array.isArray(parsed.guestViews)) parsed.guestViews = [];
      // Migrasi ringan Fase C: koleksi tamu check-in. DB lama yang belum
      // punya koleksi ini diisi tamu contoh untuk undangan demo.
      if (!Array.isArray(parsed.guests)) {
        parsed.guests = parsed.invitations?.some((i) => i.id === "inv-demo-published")
          ? demoGuests(new Date().toISOString())
          : [];
      }
      globalThis.__weddingDB = parsed;
      return globalThis.__weddingDB;
    }
  } catch {
    // file korup -> reseed
  }
  const db = seedDB();
  globalThis.__weddingDB = db;
  writeDB(db);
  return db;
}

export function writeDB(db: DB): void {
  globalThis.__weddingDB = db;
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


