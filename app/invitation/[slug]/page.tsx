import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import PinForm from "@/components/PinForm";
import PublicInvitation from "@/components/PublicInvitation";
import ViewTracker from "@/components/ViewTracker";
import { formatDateID } from "@/lib/format";
import { hasPinAccess, isValidGuestKey, pinCookieName } from "@/lib/guest";
import { isPubliclyVisible, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

function Unavailable({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-4xl text-gold">✿</p>
      <h1 className="mt-4 font-display text-3xl">{title}</h1>
      <p className="mt-2 max-w-md text-stone-500">{text}</p>
    </div>
  );
}

export default async function PublicInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string; k?: string; lihat?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv) notFound();

  // Fase A — draft gratis: halaman publik terkunci sampai draft diaktifkan.
  if (inv.status === "draft") {
    return (
      <Unavailable
        title="Undangan Belum Aktif"
        text="Undangan ini masih berupa draft gratis dan belum diaktifkan oleh mempelai, sehingga belum dapat dibuka tamu. Silakan hubungi mempelai untuk informasi lebih lanjut."
      />
    );
  }

  // Halaman publik hanya untuk undangan published + aktif + belum expired (PRD §3.8).
  if (!isPubliclyVisible(inv)) {
    return (
      <Unavailable
        title="Undangan Tidak Tersedia"
        text="Undangan ini belum dipublikasikan, sudah kedaluwarsa, atau sedang dinonaktifkan. Silakan hubungi mempelai untuk informasi lebih lanjut."
      />
    );
  }
  const template = db.templates.find((t) => t.id === inv.templateId);
  if (!template) notFound();

  const c = inv.content;
  const coupleTitle = `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`;

  // Fase B — gerbang PIN privat, ditegakkan di server saat render:
  // lolos bila (a) tautan per-tamu membawa key valid, atau (b) cookie akses
  // PIN (dari form PIN) valid. Konten undangan tidak dikirim sama sekali
  // sebelum lolos.
  if (inv.pin) {
    const cookieStore = await cookies();
    const viaKey = isValidGuestKey(inv.id, sp.k);
    const viaCookie = hasPinAccess(inv.id, cookieStore.get(pinCookieName(inv.id))?.value);
    if (!viaKey && !viaCookie) {
      return <PinForm slug={slug} coupleTitle={coupleTitle} />;
    }
  }

  const rsvps = db.rsvps
    .filter((r) => r.invitationId === inv.id)
    .map((r) => ({ guestName: r.guestName, message: r.message, attendanceStatus: r.attendanceStatus }));

  // Fase B — mode ucapan terima kasih menggantikan isi undangan, dengan
  // jalan kembali "Lihat undangan" (?lihat=undangan).
  if (inv.thankYouEnabled && sp.lihat !== "undangan") {
    const keep = new URLSearchParams();
    if (sp.to) keep.set("to", sp.to);
    if (sp.k) keep.set("k", sp.k);
    keep.set("lihat", "undangan");
    const bg = template.config.backgroundColor;
    const primary = inv.design.primaryColor || template.config.primaryColor;
    return (
      <div className="template-surface min-h-[100dvh]" style={{ backgroundColor: bg, color: template.config.textColor }}>
        <ViewTracker slug={slug} guestName={sp.to} />
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-stone-500">Terima Kasih</p>
          <h1 className="mt-4 font-display text-5xl leading-tight" style={{ color: primary }}>
            {coupleTitle}
          </h1>
          {(c.receptionDate || c.akadDate) && (
            <p className="mt-3 text-stone-600">{formatDateID(c.receptionDate || c.akadDate)}</p>
          )}
          {inv.thankYouPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={inv.thankYouPhoto} alt={coupleTitle} className="mt-8 h-64 w-full max-w-md rounded-3xl object-cover shadow" />
          )}
          <p className="mt-8 max-w-xl whitespace-pre-line leading-relaxed text-stone-600">
            {inv.thankYouMessage ||
              "Terima kasih atas kehadiran, doa, dan restu Bapak/Ibu/Saudara/i. Kehadiran Anda sangat berarti bagi kami dan keluarga."}
          </p>
          <p className="mt-6 font-display text-2xl" style={{ color: primary }}>{coupleTitle}</p>
          <Link
            href={`/invitation/${slug}?${keep.toString()}`}
            className="mt-10 rounded-full border px-6 py-2.5 text-sm font-medium"
            style={{ borderColor: primary, color: primary }}
          >
            Lihat Undangan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl sm:px-4 sm:py-6">
      <ViewTracker slug={slug} guestName={sp.to} />
      <div className="overflow-hidden border-stone-200 sm:rounded-3xl sm:border">
        <PublicInvitation invitation={inv} template={template} guestName={sp.to} rsvps={rsvps} />
      </div>
    </div>
  );
}
