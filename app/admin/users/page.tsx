import UsersManager, { type AdminUserRow } from "@/components/admin/UsersManager";
import { getCurrentUser } from "@/lib/auth";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const me = await getCurrentUser();
  const db = await readDB();
  const rows: AdminUserRow[] = db.users
    .filter((u) => u.status !== "deleted")
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
      invitationCount: db.invitations.filter((i) => i.userId === u.id).length,
    }));
  return (
    <div>
      <h1 className="font-display text-3xl">Pengguna</h1>
      <p className="mt-1 text-stone-500">Kelola akun pengguna: edit data, ubah role, nonaktifkan, atau hapus.</p>
      <div className="mt-6">
        <UsersManager users={rows} currentUserId={me?.id ?? ""} />
      </div>
    </div>
  );
}
