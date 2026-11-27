import { notFound } from "next/navigation";
import PublicInvitation from "@/components/PublicInvitation";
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
  searchParams: Promise<{ to?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const db = readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv) notFound();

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
  const rsvps = db.rsvps
    .filter((r) => r.invitationId === inv.id)
    .map((r) => ({ guestName: r.guestName, message: r.message, attendanceStatus: r.attendanceStatus }));

  return (
    <div className="mx-auto max-w-3xl sm:px-4 sm:py-6">
      <div className="overflow-hidden border-stone-200 sm:rounded-3xl sm:border">
        <PublicInvitation invitation={inv} template={template} guestName={sp.to} rsvps={rsvps} />
      </div>
    </div>
  );
}
