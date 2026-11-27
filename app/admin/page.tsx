import { redirect } from "next/navigation";
import AdminInvitationActions from "@/components/AdminInvitationActions";
import { getCurrentUser } from "@/lib/auth";
import { effectiveStatus, formatDateID, formatRupiah, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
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
  const db = readDB();
  const paidOrders = db.orders.filter((o) => o.status === "paid");
  const revenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const activeInv = db.invitations.filter((i) => effectiveStatus(i) === "active").length;
  const expiredInv = db.invitations.filter((i) => effectiveStatus(i) === "expired").length;
  const templateUse = db.templates.map((t) => ({
    name: t.name,
    count: db.invitations.filter((i) => i.templateId === t.id).length,
  })).sort((a, b) => b.count - a.count);

  const stats: [string, string | number][] = [
    ["Total User", db.users.length],
    ["Total Undangan", db.invitations.length],
    ["Undangan Aktif", activeInv],
    ["Undangan Expired", expiredInv],
    ["Total Transaksi", db.orders.length],
    ["Pembayaran Berhasil", paidOrders.length],
    ["Pembayaran Pending", db.orders.filter((o) => o.status === "pending").length],
    ["Total Pendapatan", formatRupiah(revenue)],
  ];

  const th = "px-4 py-3 text-left";
  const td = "px-4 py-3";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl">Dashboard Admin</h1>
      <p className="mt-1 text-stone-500">Ringkasan platform UndanganKita.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="font-display text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-stone-500">
        Template terpopuler: {templateUse.map((t) => `${t.name} (${t.count})`).join(" · ")}
      </p>

      <h2 className="mt-10 font-display text-2xl">Transaksi Terbaru</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr><th className={th}>Invoice</th><th className={th}>User</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}>Tanggal</th></tr>
          </thead>
          <tbody>
            {db.orders.slice(0, 10).map((o) => (
              <tr key={o.id} className="border-b border-stone-50">
                <td className={`${td} font-mono text-xs`}>{o.orderNumber}</td>
                <td className={td}>{db.users.find((u) => u.id === o.userId)?.email ?? o.userId}</td>
                <td className={td}>{formatRupiah(o.total)}</td>
                <td className={`${td} capitalize`}>{o.status}</td>
                <td className={td}>{formatDateID(o.createdAt)}</td>
              </tr>
            ))}
            {db.orders.length === 0 && <tr><td colSpan={5} className={`${td} text-center text-stone-400`}>Belum ada transaksi.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 font-display text-2xl">Semua Undangan</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr><th className={th}>Undangan</th><th className={th}>Pemilik</th><th className={th}>Template</th><th className={th}>Status</th><th className={th}>Berakhir</th><th className={th}>Aksi Admin</th></tr>
          </thead>
          <tbody>
            {db.invitations.map((inv) => {
              const status = effectiveStatus(inv);
              return (
                <tr key={inv.id} className="border-b border-stone-50">
                  <td className={td}><span className="font-medium">{inv.name}</span><br /><span className="text-xs text-stone-400">/{inv.slug} · {inv.published ? "published" : "draft"}</span></td>
                  <td className={td}>{db.users.find((u) => u.id === inv.userId)?.email ?? "-"}</td>
                  <td className={td}>{db.templates.find((t) => t.id === inv.templateId)?.name ?? "-"}</td>
                  <td className={`${td} capitalize`}>{status}</td>
                  <td className={td}>{formatDateID(inv.expiredAt)}</td>
                  <td className={td}><AdminInvitationActions invitationId={inv.id} status={status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl">Pengguna</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr><th className={th}>Nama</th><th className={th}>Email</th><th className={th}>Role</th></tr>
              </thead>
              <tbody>
                {db.users.map((u) => (
                  <tr key={u.id} className="border-b border-stone-50">
                    <td className={td}>{u.name}</td><td className={td}>{u.email}</td><td className={`${td} capitalize`}>{u.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h2 className="font-display text-2xl">Paket Harga</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr><th className={th}>Paket</th><th className={th}>Durasi</th><th className={th}>Harga</th><th className={th}>Status</th></tr>
              </thead>
              <tbody>
                {db.packages.map((p) => (
                  <tr key={p.id} className="border-b border-stone-50">
                    <td className={td}>{p.name}</td><td className={td}>{p.durationDays} hari</td><td className={td}>{formatRupiah(p.price)}</td><td className={`${td} capitalize`}>{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2 className="mt-8 font-display text-2xl">Template</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr><th className={th}>Nama</th><th className={th}>Kategori</th><th className={th}>Status</th></tr>
              </thead>
              <tbody>
                {db.templates.map((t) => (
                  <tr key={t.id} className="border-b border-stone-50">
                    <td className={td}>{t.name}</td>
                    <td className={td}>{db.categories.find((c) => c.id === t.categoryId)?.name ?? "-"}</td>
                    <td className={`${td} capitalize`}>{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {db.activityLogs.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-2xl">Aktivitas Terbaru</h2>
          <ul className="mt-3 space-y-1 rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-600">
            {db.activityLogs.slice(0, 10).map((l) => (
              <li key={l.id}>· {l.description} <span className="text-xs text-stone-400">({formatDateID(l.createdAt)})</span></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
