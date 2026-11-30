import { NextResponse } from "next/server";
import { getCurrentUser, uid } from "@/lib/auth";
import {
  createDraftCarryToken,
  DRAFT_CARRY_COOKIE,
  DRAFT_CARRY_MAX_AGE_SECONDS,
} from "@/lib/draftCarry";
import { emptyInvitationContent, logActivity, readDB, slugify, writeDB } from "@/lib/store";
import type { Invitation } from "@/lib/types";

// POST /api/invitations/draft — Fase A: buat undangan DRAFT GRATIS dari
// template mana pun (coba dulu, bayar belakangan). Draft dapat diedit penuh
// dan di-preview pemiliknya, tetapi halaman publiknya terkunci sampai draft
// diaktifkan lewat checkout + pembayaran (lihat lib/activate.ts kind
// "activation"). Body: { templateId, groomName?, brideName? } — nama dari
// panel "Pasang Nama Kalian" di katalog/detail template langsung terpakai
// sebagai nama mempelai di draft, bukan hanya untuk preview.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const templateId = String(body.templateId ?? "");
  const groomName = String(body.groomName ?? "").trim().slice(0, 60);
  const brideName = String(body.brideName ?? "").trim().slice(0, 60);
  const db = await readDB();
  const template = db.templates.find((t) => t.id === templateId && t.status === "published");
  if (!template) {
    return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 400 });
  }

  const now = new Date();
  const baseName = user.name.split(" ")[0] || "mempelai";
  let slug = slugify(`undangan-${baseName}`) + "-" + uid("").slice(0, 5);
  while (db.invitations.some((i) => i.slug === slug)) {
    slug = slugify(`undangan-${baseName}`) + "-" + uid("").slice(0, 5);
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
    userId: user.id,
    templateId: template.id,
    orderItemId: null,
    name:
      groomName && brideName
        ? `Undangan ${content.groomNickname} & ${content.brideNickname}`
        : `Undangan ${user.name}`.trim(),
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
  logActivity(db, user.id, "create_draft", "invitations", inv.id,
    `Draft gratis dibuat dari template ${template.name}`);
  await writeDB(db);
  const res = NextResponse.json({ ok: true, invitationId: inv.id, slug: inv.slug });
  // Anti-404 beda instance: draft ikut terbawa sebagai cookie mandiri
  // bertanda tangan (lib/draftCarry.ts). Bila render editor berikutnya
  // dilayani instance serverless lain yang DB-nya belum punya draft ini,
  // editor membaca dari cookie dan simpan pertama menyembuhkan DB-nya.
  res.cookies.set(DRAFT_CARRY_COOKIE, createDraftCarryToken(inv), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DRAFT_CARRY_MAX_AGE_SECONDS,
  });
  return res;
}
