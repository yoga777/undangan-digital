import InvitationsManager, { type AdminInvitationRow } from "@/components/admin/InvitationsManager";
import { effectiveStatus, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminInvitationsPage() {
  const db = await readDB();
  const rows: AdminInvitationRow[] = db.invitations.map((inv) => ({
    id: inv.id,
    name: inv.name,
    slug: inv.slug,
    ownerEmail: db.users.find((u) => u.id === inv.userId)?.email ?? inv.userId,
    templateName: db.templates.find((t) => t.id === inv.templateId)?.name ?? "-",
    status: effectiveStatus(inv),
    rawStatus: inv.status,
    published: inv.published,
    expiredAt: inv.expiredAt,
    createdAt: inv.createdAt,
  }));
  return (
    <div>
      <h1 className="font-display text-3xl">Undangan</h1>
      <p className="mt-1 text-stone-500">Semua undangan pengguna: nonaktifkan, aktifkan, perpanjang, publikasikan, atau hapus.</p>
      <div className="mt-6">
        <InvitationsManager invitations={rows} />
      </div>
    </div>
  );
}
