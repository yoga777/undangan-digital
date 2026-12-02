import { NextResponse } from "next/server";
import { getCurrentUser, uid } from "@/lib/auth";
import {
  createDraftCarryToken,
  DRAFT_CARRY_COOKIE,
  DRAFT_CARRY_MAX_AGE_SECONDS,
  GUEST_OWNER_ID,
} from "@/lib/draftCarry";
import { emptyInvitationContent, logActivity, readDB, slugify, writeDB } from "@/lib/store";
import type { Invitation } from "@/lib/types";

// POST /api/invitations/draft — buat undangan DRAFT GRATIS dari template
// mana pun (coba dulu, bayar belakangan). Draft dapat diedit penuh dan
// di-preview pemiliknya, tetapi halaman publiknya terkunci sampai draft
// diaktifkan lewat checkout + pembayaran (lihat lib/activate.ts kind
// "activation"). Body: { templateId, groomName?, brideName? } — nama dari
// panel "Pasang Nama Kalian" di katalog/detail template langsung terpakai
// sebagai nama mempelai di draft, bukan hanya untuk preview.
//
// BOLEH TANPA LOGIN (revisi reviewer): pengunjung yang belum masuk tetap
// bisa membuat & mengedit draft — draft-nya dimiliki penanda tamu
// (GUEST_OWNER_ID) dan hanya bisa dibuka lewat cookie draft_carry
// bertanda tangan. Login baru diminta saat menyimpan draft ke akun
// (klaim) atau membayar. Slug: bila nama mempelai diberikan, URL publik
// memakai nama pasangan (slugify "pria-wanita", sufiks -2, -3, … bila
// sudah dipakai); tanpa nama, slug acak seperti sebelumnya.
export async function POST(req: Request) {
  const user = await getCurrentUser();

  const body = await req.json().catch(() => ({}));
  const templateId = String(body.templateId ?? "");
  const groomName = String(body.groomName ?? "").trim().slice(0, 60);
  const brideName = String(body.brideName ?? "").trim().slice(0, 60);
  const db = await readDB();
  const template = db.templates.find((t) => t.id === templateId && t.status === "published");
  if (!template) {
    return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 400 });
  }

  const ownerId = user?.id ?? GUEST_OWNER_ID;
  const now = new Date();

  // Slug dari nama pasangan bila ada; fallback slug acak lama.
  const nameParts = [groomName, brideName].filter(Boolean);
  const baseSlug = nameParts.length > 0 ? slugify(nameParts.join("-")) : "";
  let slug: string;
  if (baseSlug.length >= 3) {
    slug = baseSlug;
    let n = 2;
    while (db.invitations.some((i) => i.slug === slug)) {
      slug = `${baseSlug}-${n}`;
      n += 1;
    }
  } else {
    const baseName = user?.name.split(" ")[0] || "mempelai";
    slug = slugify(`undangan-${baseName}`) + "-" + uid("").slice(0, 5);
    while (db.invitations.some((i) => i.slug === slug)) {
      slug = slugify(`undangan-${baseName}`) + "-" + uid("").slice(0, 5);
    }
  }

  const content = emptyInvitationContent();
  if (groomName) {
    content.groomName = groomName;
    content.groomNickname = groomName.split(" ")[0];
  }
  if (brideName) {
    content.brideName = brideName;
    content.brideNickname = brideName.split(" ")[0];
  }

  const inv: Invitation = {
    id: uid("inv-"),
    userId: ownerId,
    templateId: template.id,
    orderItemId: null,
    name:
      groomName && brideName
        ? `Undangan ${content.groomNickname} & ${content.brideNickname}`
        : `Undangan ${user?.name ?? "Saya"}`.trim(),
    slug,
    status: "draft",
    published: false,
    startedAt: null,
    expiredAt: null,
    pin: null,
    thankYouEnabled: false,
    thankYouMessage: "",
    thankYouPhoto: "",
    content,
    design: {
      primaryColor: template.config.primaryColor,
      displayFont: template.config.displayFont,
      language: "id",
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.invitations.unshift(inv);
  if (user) {
    logActivity(db, user.id, "create_draft", "invitations", inv.id,
      `Draft gratis dibuat dari template ${template.name}`);
  }
  await writeDB(db);
  const res = NextResponse.json({ ok: true, invitationId: inv.id, slug: inv.slug });
  // Anti-404 beda instance + bukti kepemilikan mode tamu: draft ikut
  // terbawa sebagai cookie mandiri bertanda tangan (lib/draftCarry.ts).
  // Bila render editor berikutnya dilayani instance serverless lain yang
  // DB-nya belum punya draft ini, editor membaca dari cookie dan simpan
  // pertama menyembuhkan DB-nya. Untuk tamu, cookie inilah satu-satunya
  // kunci membuka editornya.
  res.cookies.set(DRAFT_CARRY_COOKIE, createDraftCarryToken(inv), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DRAFT_CARRY_MAX_AGE_SECONDS,
  });
  return res;
}
