"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
import { formatRupiah } from "@/lib/format";

// Tombol "Saya Sudah Bayar" untuk mode QRIS manual. Wajib lewat modal
// konfirmasi kustom proyek (bukan window.confirm). Menekan tombol ini TIDAK
// mengaktifkan undangan — hanya menandai order "awaiting_confirmation";
// admin yang mengaktifkan lewat "Tandai Lunas" setelah memeriksa mutasi.
export default function QrisConfirmButton({
  orderId,
  amount,
  orderNumber,
}: {
  orderId: string;
  amount: number;
  orderNumber: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirmPaid() {
    const ok = await confirm({
      title: "Sudah transfer via QRIS?",
      message:
        `Pastikan Anda sudah mentransfer PERSIS ${formatRupiah(amount)} untuk invoice ${orderNumber}. ` +
        "Setelah ini, pembayaran Anda menunggu pemeriksaan mutasi oleh admin sebelum undangan diaktifkan.",
      confirmLabel: "Ya, Saya Sudah Bayar",
    });
    if (!ok) return;
    setLoading(true);
    setError("");
    const res = await fetch(`/api/orders/${orderId}/confirm-payment`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Konfirmasi pembayaran gagal.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button
        onClick={confirmPaid}
        disabled={loading}
        className="w-full rounded-full bg-gold py-3.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Memproses..." : "Saya Sudah Bayar"}
      </button>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
