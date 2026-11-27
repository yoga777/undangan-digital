import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Layout khusus area admin: sidebar sendiri, TANPA navbar/footer situs
// publik (SiteChrome juga menyembunyikan chrome publik di /admin/*).
// Guard di sini berlaku untuk semua halaman /admin/**: wajib login dan
// role admin.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">403 — Khusus Admin</h1>
        <p className="mt-2 text-stone-500">Akun Anda tidak memiliki akses admin.</p>
      </div>
    );
  }
  return <AdminShell adminName={user.name}>{children}</AdminShell>;
}
