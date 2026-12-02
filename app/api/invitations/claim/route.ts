import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  claimCarriedGuestDraft,
  createDraftCarryToken,
  DRAFT_CARRY_COOKIE,
  DRAFT_CARRY_MAX_AGE_SECONDS,
  GUEST_OWNER_ID,
  readCarriedDraft,
} from "@/lib/draftCarry";
import { logActivity, readDB, writeDB } from "@/lib/store";

// POST /api/invitations/claim — klaim draft MODE TAMU (dibuat tanpa login)
// menjadi milik pengguna yang sedang masuk. Draft tamu dikenali dari
// cookie draft_carry bertanda tangan yang pemiliknya masih penanda tamu
// (GUEST_OWNER_ID). Idempoten: bila draft sudah ada di DB atas nama
// pengguna ini, tidak ada perubahan selain penyegaran cookie. Cookie
// carry diperbarui dengan pemilik baru agar jalur baca-dari-cookie
// (beda instance) tetap konsisten setelah klaim.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Silakan login dulu." }, { status: 401 });

  const carried = await readCarriedDraft();
  if (!carried || carried.userId !== GUEST_OWNER_ID) {
    return NextResponse.json({ ok: true, claimed: false });
  }

  const db = await readDB();
  const result = claimCarriedGuestDraft(db, carried, user.id);
  if (!result) {
    // Id draft ternyata milik pengguna lain — jangan bocorkan apa pun.
    return NextResponse.json({ ok: true, claimed: false });
  }
  const { inv: claimed, changed } = result;
  if (changed) {
    logActivity(db, user.id, "claim_draft", "invitations", claimed.id,
      "Draft mode tamu diklaim ke akun");
  }
  await writeDB(db);
  const res = NextResponse.json({
    ok: true,
    claimed: changed,
    invitationId: claimed.id,
    slug: claimed.slug,
  });
  res.cookies.set(DRAFT_CARRY_COOKIE, createDraftCarryToken(claimed), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DRAFT_CARRY_MAX_AGE_SECONDS,
  });
  return res;
}
