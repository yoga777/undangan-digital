import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import GuestManager from "@/components/GuestManager";
import StoryCardButton from "@/components/StoryCardButton";
import { getCurrentUser } from "@/lib/auth";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

// Fase C — Halaman kelola tamu & QR check-in milik pemilik undangan.
export default async function GuestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.id === id);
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
  const guests = (db.guests ?? [])
    .filter((g) => g.invitationId === inv.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/dashboard" className="text-sm text-stone-500 hover:text-ink">← Kembali ke Dashboard</Link>
      <h1 className="mt-3 font-display text-3xl">Tamu & Check-in</h1>
      <p className="mt-1 text-sm text-stone-500">
        {inv.name} · /invitation/{inv.slug} — setiap tamu mendapat kode unik & QR.
        Tamu memindai QR saat tiba, namanya tampil di Layar Sapa.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <a
          href={`/invitation/${inv.slug}/sapa`}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
        >
          Buka Layar Sapa
        </a>
        <a
          href={`/invitation/${inv.slug}/layar`}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold"
        >
          Buka Layar Ucapan
        </a>
        <StoryCardButton invitation={inv} template={template} />
      </div>

      <div className="mt-8">
        <GuestManager invitationId={inv.id} slug={inv.slug} initialGuests={guests} />
      </div>
    </div>
  );
}
