import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PublicInvitation from "@/components/PublicInvitation";
import { getCurrentUser } from "@/lib/auth";
import { getCarriedDraft } from "@/lib/draftCarry";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PreviewInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const db = await readDB();
  let inv = db.invitations.find((i) => i.id === id);
  if (!inv) {
    // Sama seperti halaman editor: draft baru dari instance lain dibaca
    // dari cookie draft_carry sebelum 404.
    inv = (await getCarriedDraft(id, user.id)) ?? undefined;
  }
  if (!inv) notFound();
  if (inv.userId !== user.id && user.role !== "admin") notFound();
  const template = db.templates.find((t) => t.id === inv.templateId);
  if (!template) notFound();

  return (
    <div>
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
        Mode Preview — tampilan ini hanya untuk Anda.{" "}
        <Link href={`/dashboard/invitations/${inv.id}/edit`} className="font-semibold underline">Kembali ke Editor</Link>
        {" · "}
        <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
      </div>
      <div className="mx-auto max-w-3xl px-0 py-6 sm:px-4">
        <div className="overflow-hidden border border-stone-200 sm:rounded-3xl">
          <PublicInvitation invitation={inv} template={template} interactive={false} />
        </div>
      </div>
    </div>
  );
}
