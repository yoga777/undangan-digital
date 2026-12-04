import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { orderStatusLabel } from "@/lib/format";
import { formatDateID, formatRupiah, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await readDB();
  const myOrders = db.orders.filter((o) => o.userId === user.id);

  return (
    <div>
      <h1 className="font-display text-3xl">Riwayat Transaksi</h1>
      <p className="mt-1 text-stone-500">Semua pembelian dan perpanjangan paket Anda.</p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-stone-100 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {myOrders.map((o) => (
              <tr key={o.id} className="border-b border-stone-50">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{formatDateID(o.createdAt)}</td>
                <td className="px-4 py-3">{formatRupiah(o.total)}</td>
                <td className="px-4 py-3">{orderStatusLabel(o.status)}</td>
                <td className="px-4 py-3">
                  {o.status === "pending" && (
                    <Link href={`/payment/${o.id}`} className="font-medium text-gold underline">Bayar</Link>
                  )}
                  {o.status === "awaiting_confirmation" && (
                    <span className="text-blue-700">Pembayaran menunggu konfirmasi admin</span>
                  )}
                </td>
              </tr>
            ))}
            {myOrders.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-stone-400">Belum ada transaksi.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
