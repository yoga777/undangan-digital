"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { InvitationTemplate, Package } from "@/lib/types";
import { formatRupiah } from "@/lib/format";
import { useConfirm } from "@/components/ConfirmProvider";

export default function CheckoutClient({
  template,
  packages,
  extensionFor,
  activationFor,
}: {
  template?: InvitationTemplate;
  packages: Package[];
  extensionFor?: { id: string; name: string; slug: string };
  activationFor?: { id: string; name: string; slug: string };
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [packageId, setPackageId] = useState(packages[1]?.id ?? packages[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    const pkg = packages.find((p) => p.id === packageId);
    const kindLabel = activationFor
      ? "mengaktifkan draft undangan"
      : extensionFor
        ? "memperpanjang undangan"
        : "membuat undangan baru";
    const ok = await confirm({
      title: "Buat pesanan ini?",
      message: `Anda akan ${kindLabel} dengan paket ${pkg?.name ?? ""} (${pkg?.durationDays ?? 0} hari) seharga ${pkg ? formatRupiah(pkg.price) : ""}. Invoice berlaku 24 jam dan masa aktif dihitung sejak pembayaran terkonfirmasi.`,
      confirmLabel: "Ya, Buat Pesanan",
    });
    if (!ok) return;
    setLoading(true);
    setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId,
        templateId: template?.id,
        invitationId: extensionFor?.id ?? activationFor?.id,
        mode: activationFor ? "activation" : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal membuat pesanan.");
      return;
    }
    // Selalu ke halaman pembayaran: di sana pembayaran Midtrans dibuka
    // sebagai POPUP Snap.js (bukan redirect halaman penuh ke vtweb).
    router.push(`/payment/${data.orderId}`);
  }

  return (
    <div>
      <div className="space-y-3">
        {packages.map((p) => (
          <label
            key={p.id}
            className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-4 ${packageId === p.id ? "border-gold bg-amber-50/60" : "border-stone-200 bg-white"}`}
          >
            <span className="flex gap-3">
              <input type="radio" name="pkg" checked={packageId === p.id} onChange={() => setPackageId(p.id)} className="mt-1" />
              <span>
                <span className="font-display text-lg">{p.name}</span>
                <span className="block text-sm text-stone-500">
                  {p.description} · {p.durationDays} hari
                </span>
                <span className="mt-1 block text-xs text-stone-400">{p.features.join(" · ")}</span>
              </span>
            </span>
            <span className="font-display text-lg font-semibold">{formatRupiah(p.price)}</span>
          </label>
        ))}
      </div>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button
        onClick={submit}
        disabled={loading || !packageId}
        className="mt-6 w-full rounded-full bg-gold py-3.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Membuat invoice..." : "Buat Pesanan & Lanjut ke Pembayaran"}
      </button>
      <p className="mt-3 text-center text-xs text-stone-400">
        Masa aktif dihitung sejak pembayaran terkonfirmasi, bukan sejak pemesanan.
      </p>
    </div>
  );
}
