import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import EditorForm from "@/components/EditorForm";
import { getCurrentUser } from "@/lib/auth";
import { getCarriedDraft } from "@/lib/draftCarry";
import { effectiveStatus, formatDateID, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EditInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ activated?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const sp = await searchParams;
  const db = await readDB();
  let inv = db.invitations.find((i) => i.id === id);
  if (!inv) {
    // Beda instance serverless: draft baru mungkin belum ada di DB
    // instance ini. Baca dari cookie draft_carry (terverifikasi tanda
    // tangan + id + pemilik) sebelum menyerah ke 404.
    inv = (await getCarriedDraft(id, user.id)) ?? undefined;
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
        <EditorForm invitation={inv} template={template} />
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
