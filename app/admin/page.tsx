import Link from "next/link";
import { orderStatusLabel } from "@/lib/format";
import { effectiveStatus, formatDateID, formatRupiah, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

// Ringkasan admin — guard role ada di app/admin/layout.tsx.
export default async function AdminPage() {
  const db = await readDB();
  const paidOrders = db.orders.filter((o) => o.status === "paid");
  const revenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const activeInv = db.invitations.filter((i) => effectiveStatus(i) === "active").length;
  const expiredInv = db.invitations.filter((i) => effectiveStatus(i) === "expired").length;
  const templateUse = db.templates
    .map((t) => ({ name: t.name, count: db.invitations.filter((i) => i.templateId === t.id).length }))
    .sort((a, b) => b.count - a.count);

  const stats: [string, string | number][] = [
    ["Total User", db.users.filter((u) => u.status !== "deleted").length],
    ["Total Undangan", db.invitations.length],
    ["Undangan Aktif", activeInv],
    ["Undangan Expired", expiredInv],
    ["Total Transaksi", db.orders.length],
    ["Pembayaran Berhasil", paidOrders.length],
    ["Pembayaran Pending", db.orders.filter((o) => o.status === "pending").length],
    ["Menunggu Konfirmasi", db.orders.filter((o) => o.status === "awaiting_confirmation").length],
    ["Total Pendapatan", formatRupiah(revenue)],
  ];

  const th = "px-4 py-3 text-left";
  const td = "px-4 py-3";

  return (
    <div>
      <h1 className="font-display text-3xl">Ringkasan</h1>
      <p className="mt-1 text-stone-500">Kondisi platform UndanganKita saat ini. Kelola data lewat menu di sidebar.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="font-display text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-stone-500">
        Template terpopuler: {templateUse.map((t) => `${t.name} (${t.count})`).join(" · ") || "-"}
      </p>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-2xl">Transaksi Terbaru</h2>
        <Link href="/admin/orders" className="text-sm font-medium text-gold hover:underline">Kelola transaksi →</Link>
      </div>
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
                <td className={td}>{orderStatusLabel(o.status)}</td>
                <td className={td}>{formatDateID(o.createdAt)}</td>
              </tr>
            ))}
            {db.orders.length === 0 && <tr><td colSpan={5} className={`${td} text-center text-stone-400`}>Belum ada transaksi.</td></tr>}
          </tbody>
        </table>
      </div>

      {db.activityLogs.length > 0 && (
        <>
          <div className="mt-10 flex items-center justify-between">
            <h2 className="font-display text-2xl">Aktivitas Terbaru</h2>
            <Link href="/admin/logs" className="text-sm font-medium text-gold hover:underline">Semua log →</Link>
          </div>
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
