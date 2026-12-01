"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

export default function PayDemoButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    const ok = await confirm({
      title: "Konfirmasi pembayaran simulasi?",
      message: "Pesanan akan ditandai lunas (mode simulasi) dan undangan langsung diaktifkan.",
      confirmLabel: "Ya, Bayar",
    });
    if (!ok) return;
    setLoading(true);
    setError("");
    const res = await fetch(`/api/orders/${orderId}/pay-demo`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Pembayaran simulasi gagal.");
      return;
    }
    if (data.invitationId) {
      router.push(`/dashboard/invitations/${data.invitationId}/edit?activated=1`);
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  }

  return (
    <div>
      <button
        onClick={pay}
        disabled={loading}
        className="w-full rounded-full bg-gold py-3.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Memproses..." : "Bayar Sekarang (Simulasi)"}
      </button>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
