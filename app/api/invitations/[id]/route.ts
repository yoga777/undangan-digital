import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  claimCarriedGuestDraft,
  getCarriedDraft,
  GUEST_OWNER_ID,
  readCarriedDraft,
} from "@/lib/draftCarry";
import { isEditable, logActivity, readDB, writeDB } from "@/lib/store";

// PATCH /api/invitations/[id] — simpan konten & desain dari editor.
// PROTEKSI BACKEND (PRD §3.8): cek kepemilikan + status aktif + belum expired
// di server. Mengembalikan 403 bila tidak memenuhi — bukan hanya UI.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });
  const { id } = await params;
  const db = await readDB();
  let inv = db.invitations.find((i) => i.id === id);
  if (!inv) {
    // Self-healing beda instance: draft yang baru dibuat di instance lain
    // dibawa browser lewat cookie draft_carry. Masukkan dulu ke DB
    // instance ini, lalu patch diterapkan seperti biasa — sejak simpan
    // pertama ini undangan menjadi record normal di sini.
    const carried = await getCarriedDraft(id, user.id);
    if (carried) {
      db.invitations.unshift(carried);
      logActivity(db, user.id, "self_heal_draft", "invitations", carried.id,
        "Draft dimasukkan dari cookie draft_carry (beda instance)");
      inv = carried;
    }
  }
  if (!inv) {
    // Varian mode tamu: draft dibuat tanpa login di instance lain —
    // klaim carry tamu langsung menjadi milik pengguna ini.
    const carriedGuest = await readCarriedDraft();
    if (carriedGuest && carriedGuest.id === id && carriedGuest.userId === GUEST_OWNER_ID) {
      const result = claimCarriedGuestDraft(db, carriedGuest, user.id);
      if (result) {
        inv = result.inv;
        logActivity(db, user.id, "claim_draft", "invitations", inv.id,
          "Draft mode tamu diklaim ke akun (dari simpan editor, beda instance)");
      }
    }
  }
  if (!inv) return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  // Draft MODE TAMU yang dibawa cookie pengunjung ini: klaim dulu ke
  // akun yang sedang masuk, baru cek kepemilikan seperti biasa.
  if (inv.userId === GUEST_OWNER_ID) {
    const carried = await readCarriedDraft();
    if (carried && carried.id === id && carried.userId === GUEST_OWNER_ID) {
      const result = claimCarriedGuestDraft(db, carried, user.id);
      if (result) {
        inv = result.inv;
        if (result.changed) {
          logActivity(db, user.id, "claim_draft", "invitations", inv.id,
            "Draft mode tamu diklaim ke akun (dari simpan editor)");
          await writeDB(db);
        }
      }
    }
  }
  if (inv.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Undangan ini bukan milik Anda." }, { status: 403 });
  }
  if (!isEditable(inv)) {
    return NextResponse.json(
      { error: "Undangan tidak aktif / sudah kedaluwarsa. Perpanjangan diperlukan untuk mengedit." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  if (body.name) inv.name = String(body.name).slice(0, 120);
  // Nama URL undangan (slug): boleh diganti pemiliknya kapan pun (draft
  // maupun aktif — rute publik memang berbasis slug). Format ketat +
  // unik di seluruh undangan selain dirinya.
  if (body.slug !== undefined) {
    const slug = String(body.slug).trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 60) {
      return NextResponse.json(
        { error: "Format URL undangan tidak valid: gunakan 3–60 karakter huruf kecil, angka, dan tanda hubung (tanpa spasi)." },
        { status: 400 }
      );
    }
    if (db.invitations.some((i) => i.slug === slug && i.id !== inv.id)) {
      return NextResponse.json(
        { error: "URL undangan ini sudah dipakai undangan lain. Coba nama URL lain." },
        { status: 409 }
      );
    }
    inv.slug = slug;
  }
  if (body.content) {
    // Tautan Google Maps (Akad/Resepsi): kosong boleh; bila diisi wajib
    // URL http/https yang valid.
    for (const key of ["akadMapsUrl", "receptionMapsUrl"] as const) {
      if (body.content[key] !== undefined) {
        const value = String(body.content[key]).trim();
        if (value !== "") {
          let valid = false;
          try {
            const u = new URL(value);
            valid = u.protocol === "http:" || u.protocol === "https:";
          } catch {
            valid = false;
          }
          if (!valid) {
            return NextResponse.json(
              { error: "Tautan Google Maps harus berupa URL lengkap (diawali https://). Salin tautan dari tombol Bagikan di Google Maps." },
              { status: 400 }
            );
          }
        }
        body.content[key] = value;
      }
    }
    inv.content = { ...inv.content, ...body.content };
  }
  if (body.design) {
    inv.design = { ...inv.design, ...body.design };
  }
  // Fase B — PIN privat: string kosong/null menghapus PIN; selain itu wajib
  // 4–6 digit angka.
  if (body.pin !== undefined) {
    const pin = body.pin === null ? "" : String(body.pin).trim();
    if (pin === "") {
      inv.pin = null;
    } else if (/^\d{4,6}$/.test(pin)) {
      inv.pin = pin;
    } else {
      return NextResponse.json(
        { error: "PIN harus berupa 4–6 digit angka (atau kosongkan untuk menonaktifkan)." },
        { status: 400 }
      );
    }
  }
  // Fase B — mode ucapan terima kasih.
  if (body.thankYouEnabled !== undefined) inv.thankYouEnabled = Boolean(body.thankYouEnabled);
  if (body.thankYouMessage !== undefined) inv.thankYouMessage = String(body.thankYouMessage).slice(0, 1000);
  if (body.thankYouPhoto !== undefined) inv.thankYouPhoto = String(body.thankYouPhoto).slice(0, 500);
  inv.updatedAt = new Date().toISOString();
  logActivity(db, user.id, "edit", "invitations", inv.id, "Konten undangan diperbarui");
  await writeDB(db);
  return NextResponse.json({ ok: true, slug: inv.slug });
}
