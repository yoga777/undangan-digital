"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { FormModal, btnDanger, btnGhost, btnPrimary } from "./ConfirmModal";
import { adminApi, errMsg } from "./api";
import { formatDateID, formatRupiah, orderStatusLabel } from "@/lib/format";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  userEmail: string;
  itemLabel: string;
  total: number;
  status: string;
  createdAt: string;
  paidAt: string | null;
  paymentGateway: string;
  paymentStatus: string;
  externalReference: string | null;
  proofImage: string | null; // bukti transfer (data URL) untuk pembayaran QRIS manual
}

type Action = "markPaid" | "cancel" | "refund";

const ACTION_TEXT: Record<Action, { title: string; label: string; msg: (r: AdminOrderRow) => string }> = {
  markPaid: {
    title: "Verifikasi Manual: Tandai Lunas",
    label: "Ya, Tandai Lunas",
    msg: (r) => `Tandai order ${r.orderNumber} (${formatRupiah(r.total)}) sebagai LUNAS? Undangan akan diaktifkan/diperpanjang persis seperti pembayaran sungguhan.`,
  },
  cancel: {
    title: "Batalkan Transaksi",
    label: "Ya, Batalkan",
    msg: (r) => `Batalkan order ${r.orderNumber}? Order yang dibatalkan tidak bisa diaktifkan.`,
  },
  refund: {
    title: "Tandai Refund",
    label: "Ya, Tandai Refund",
    msg: (r) => `Tandai order ${r.orderNumber} sebagai REFUND? Status transaksi berubah; undangan yang sudah aktif tidak otomatis dinonaktifkan.`,
  },
};

export default function OrdersManager({ orders }: { orders: AdminOrderRow[] }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("semua");
  const [confirm, setConfirm] = useState<{ action: Action; row: AdminOrderRow } | null>(null);
  const [proofRow, setProofRow] = useState<AdminOrderRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = orders.filter((o) => statusFilter === "semua" || o.status === statusFilter);

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    const res = await adminApi(`/api/admin/orders/${confirm.row.id}`, "POST", { action: confirm.action });
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(
      confirm.action === "markPaid"
        ? `Order ${confirm.row.orderNumber} ditandai lunas dan undangannya diaktifkan.`
        : `Order ${confirm.row.orderNumber} diperbarui.`
    );
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="semua">Semua status</option>
          <option value="pending">Pending</option>
          <option value="awaiting_confirmation">Menunggu Konfirmasi</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
        <span className="text-sm text-stone-500">{filtered.length} transaksi</span>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Invoice</th><th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Item</th><th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Pembayaran</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className={`border-b border-stone-50 align-top ${o.status === "awaiting_confirmation" ? "bg-blue-50/70" : ""}`}>
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{o.userEmail}</td>
                <td className="px-4 py-3">{o.itemLabel}</td>
                <td className="px-4 py-3">{formatRupiah(o.total)}</td>
                <td className="px-4 py-3 text-xs">
                  {o.paymentGateway} · {o.paymentStatus}
                  {o.externalReference && <><br /><span className="text-stone-400">ref: {o.externalReference}</span></>}
                  {o.paidAt && <><br /><span className="text-stone-400">lunas {formatDateID(o.paidAt)}</span></>}
                  {o.proofImage && (
                    <button type="button" onClick={() => setProofRow(o)} className="mt-2 block" title="Lihat bukti transfer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={o.proofImage} alt={`Bukti transfer ${o.orderNumber}`} className="h-14 w-14 rounded-lg border border-stone-200 object-cover hover:ring-2 hover:ring-gold" />
                      <span className="mt-0.5 block text-left font-medium text-blue-700 underline">Bukti</span>
                    </button>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${o.status === "paid" ? "bg-emerald-50 text-emerald-700" : o.status === "pending" ? "bg-amber-50 text-amber-700" : o.status === "awaiting_confirmation" ? "bg-blue-100 font-semibold text-blue-800 ring-1 ring-blue-300" : "bg-stone-100 text-stone-500"}`}>
                    {orderStatusLabel(o.status)}
                  </span>
                  {o.status === "awaiting_confirmation" && (
                    <span className="mt-1 block text-xs font-medium text-blue-700">Periksa bukti transfer → Tandai Lunas</span>
                  )}
                </td>
                <td className="px-4 py-3">{formatDateID(o.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {o.status === "pending" && (
                      <>
                        <button className={btnPrimary} onClick={() => setConfirm({ action: "markPaid", row: o })}>Tandai Lunas</button>
                        <button className={btnGhost} onClick={() => setConfirm({ action: "cancel", row: o })}>Batalkan</button>
                      </>
                    )}
                    {o.status === "awaiting_confirmation" && (
                      <button className={btnPrimary} onClick={() => setConfirm({ action: "markPaid", row: o })}>Tandai Lunas</button>
                    )}
                    {o.status === "paid" && (
                      <button className={btnDanger} onClick={() => setConfirm({ action: "refund", row: o })}>Refund</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-6 text-center text-stone-400">Tidak ada transaksi dengan status ini.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={!!confirm}
        title={confirm ? ACTION_TEXT[confirm.action].title : ""}
        message={confirm ? ACTION_TEXT[confirm.action].msg(confirm.row) : ""}
        confirmLabel={confirm ? ACTION_TEXT[confirm.action].label : "Ya"}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />

      <FormModal open={!!proofRow} title={`Bukti Transfer — ${proofRow?.orderNumber ?? ""}`} onClose={() => setProofRow(null)}>
        {proofRow?.proofImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={proofRow.proofImage}
            alt={`Bukti transfer ${proofRow.orderNumber}`}
            className="mx-auto max-h-[70vh] w-auto max-w-full rounded-xl border border-stone-200 object-contain"
          />
        )}
        <p className="mt-3 text-center text-sm text-stone-500">
          Cocokkan nominal {proofRow ? formatRupiah(proofRow.total) : ""} dan nama pengirim dengan mutasi rekening sebelum menandai lunas.
        </p>
      </FormModal>
    </div>
  );
}
