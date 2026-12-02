import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import EditorForm from "@/components/EditorForm";
import { getCurrentUser } from "@/lib/auth";
import {
  claimCarriedGuestDraft,
  GUEST_OWNER_ID,
  readCarriedDraft,
} from "@/lib/draftCarry";
import { effectiveStatus, formatDateID, logActivity, readDB, writeDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EditInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ activated?: string }>;
}) {
  const user = await getCurrentUser();
  const { id } = await params;
  const sp = await searchParams;
  const db = await readDB();

  // MODE TAMU: tanpa sesi, editor tetap terbuka bila cookie draft_carry
  // yang valid menunjuk draft tamu dengan id ini. Semua kolom bisa diubah
  // lokal; tombol Simpan di EditorForm membuka modal "Masuk untuk
  // Menyimpan" (tidak ada PATCH untuk tamu).
  if (!user) {
    const carried = await readCarriedDraft();
    if (carried && carried.id === id && carried.userId === GUEST_OWNER_ID) {
      const template = db.templates.find((t) => t.id === carried.templateId);
      if (!template) notFound();
      return (
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Link href="/" className="text-sm text-stone-500 hover:text-ink">← Kembali ke Beranda</Link>
          <h1 className="mt-3 font-display text-3xl">Editor Undangan</h1>
          <p className="mt-1 text-sm text-stone-500">
            Template {template.name} · Draft gratis — belum aktif
          </p>
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            <strong>Mode tamu</strong> — masuk untuk menyimpan undanganmu. Kamu
            bebas mengisi dan mencoba editor ini sekarang; saat menekan
            Simpan, kamu akan diminta masuk, dan draft ini otomatis menjadi
            milik akunmu.
          </div>
          <div className="mt-8">
            <EditorForm invitation={carried} template={template} guestMode />
          </div>
        </div>
      );
    }
    redirect("/login");
  }

  let inv = db.invitations.find((i) => i.id === id);
  let fromGuestCarry = false;
  // Cookie draft_carry (terverifikasi tanda tangan) dipakai untuk dua hal:
  // (1) draft MODE TAMU yang id-nya cocok diklaim ke akun ini — baik
  // record-nya sudah ada di DB instance ini (ditulis draft route dengan
  // pemilik "guest") maupun belum ada sama sekali (beda instance);
  // (2) draft milik sendiri yang belum ada di DB instance ini dipakai
  // apa adanya (anti-404 beda instance).
  const carried = await readCarriedDraft();
  const carryMatches = carried && carried.id === id ? carried : null;
  if (carryMatches?.userId === GUEST_OWNER_ID && (!inv || inv.userId === GUEST_OWNER_ID || inv.userId === user.id)) {
    const result = claimCarriedGuestDraft(db, carryMatches, user.id);
    if (result) {
      if (result.changed) {
        logActivity(db, user.id, "claim_draft", "invitations", result.inv.id,
          "Draft mode tamu diklaim ke akun (dari editor)");
        await writeDB(db);
      }
      inv = result.inv;
      fromGuestCarry = true;
    }
  } else if (!inv && carryMatches?.userId === user.id) {
    inv = carryMatches;
  }
  if (!inv) notFound();
  if (inv.userId !== user.id && user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">403 — Bukan Undangan Anda</h1>
        <p className="mt-2 text-stone-500">Anda tidak memiliki akses ke undangan ini.</p>
        <Link href="/dashboard" className="mt-4 inline-block text-gold underline">Ke Dashboard</Link>
      </div>
    );
  }
  const template = db.templates.find((t) => t.id === inv.templateId);
  if (!template) notFound();
  const status = effectiveStatus(inv);

  // Proteksi masa aktif juga di lapis halaman (API tetap menjadi penegak
  // utama). Draft gratis (Fase A) BOLEH diedit; status lain terkunci.
  if (status !== "active" && status !== "draft") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">Editor Terkunci</h1>
        <p className="mt-2 text-stone-600">
          Undangan <strong>{inv.name}</strong> berstatus <strong>{status}</strong>
          {inv.expiredAt ? <> (berakhir {formatDateID(inv.expiredAt)})</> : null}. Konten Anda
          tetap tersimpan — perpanjangan masa aktif untuk membuka editor kembali.
        </p>
        <Link href={`/checkout?extend=${inv.id}`} className="mt-6 inline-block rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white">
          Perpanjang Masa Aktif
        </Link>
      </div>
    );
  }

  const rsvps = db.rsvps.filter((r) => r.invitationId === inv.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/dashboard" className="text-sm text-stone-500 hover:text-ink">← Kembali ke Dashboard</Link>
      <h1 className="mt-3 font-display text-3xl">Editor Undangan</h1>
      <p className="mt-1 text-sm text-stone-500">
        Template {template.name} ·{" "}
        {status === "draft" ? "Draft gratis — belum aktif" : <>Aktif s.d. {formatDateID(inv.expiredAt)}</>} ·{" "}
        {inv.published ? "Terpublikasi" : "Belum dipublikasikan"} · RSVP masuk: {rsvps.length}
      </p>
      {status === "draft" && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          Ini <strong>draft gratis</strong>: isi dan preview sepuasnya. Halaman publik masih
          terkunci — aktifkan dengan paket berbayar agar undangan bisa dipublikasikan dan
          dibagikan ke tamu.{" "}
          <Link href={`/checkout?activate=${inv.id}`} className="font-semibold underline">
            Aktifkan Sekarang
          </Link>
        </div>
      )}
      {sp.activated && (
        <p className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
          Pembayaran berhasil — undangan Anda sudah aktif. Silakan lengkapi kontennya di bawah ini.
        </p>
      )}
      <div className="mt-8">
        <EditorForm invitation={inv} template={template} claimOnMount={fromGuestCarry} />
      </div>

      {rsvps.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-2xl">RSVP & Ucapan Masuk</h2>
          <div className="mt-4 space-y-3">
            {rsvps.map((r) => (
              <div key={r.id} className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
                <span className="font-semibold">{r.guestName}</span>{" "}
                <span className="text-stone-500">
                  · {r.attendanceStatus === "hadir" ? `Hadir (${r.guestCount} orang)` : r.attendanceStatus === "tidak_hadir" ? "Tidak hadir" : "Ragu"}
                </span>
                {r.message && <p className="mt-1 text-stone-600">“{r.message}”</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
