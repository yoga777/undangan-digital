import UserShell from "@/components/UserShell";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Layout khusus area pengguna: sidebar sendiri seperti area admin,
// TANPA navbar/footer situs publik (SiteChrome juga menyembunyikan
// chrome publik di /dashboard/**).
// Guard TIDAK dipasang di sini: setiap halaman /dashboard/** sudah
// menegakkan login-nya sendiri, dan halaman editor juga mendukung
// mode tamu (draft_carry) tanpa sesi — layout tidak boleh me-redirect
// sebelum halaman itu memeriksanya. Bila belum ada sesi, children
// dirender apa adanya dan halaman tujuan yang mengarahkan ke /login.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;
  return <UserShell userName={user.name}>{children}</UserShell>;
}
