"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

// Fase A — tombol "Coba Gratis": membuat draft undangan gratis dari
// template ini lalu membuka editor. Boleh tanpa login (mode tamu): draft
// dimiliki penanda tamu dan dibuka lewat cookie draft_carry; login baru
// diminta saat menyimpan ke akun atau membayar.
export default function DraftButton({
  templateId,
  className = "",
  label = "Coba Gratis",
  wide = false,
  groomName = "",
  brideName = "",
}: {
  templateId: string;
  className?: string;
  label?: string;
  wide?: boolean;
  groomName?: string;
  brideName?: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    const ok = await confirm({
      title: "Buat draft undangan gratis?",
      message:
        "Draft undangan dari template ini akan dibuat dan langsung dibuka di editor — tanpa perlu masuk dulu. Draft belum tampil publik sampai diaktifkan dengan paket.",
      confirmLabel: "Ya, Buat Draft",
    });
    if (!ok) return;
    setLoading(true);
    setError("");
    const res = await fetch("/api/invitations/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId,
        ...(groomName.trim() ? { groomName: groomName.trim() } : {}),
        ...(brideName.trim() ? { brideName: brideName.trim() } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal membuat draft.");
      return;
    }
    router.push(`/dashboard/invitations/${data.invitationId}/edit`);
  }

  return (
    <span className={wide ? "flex flex-1 flex-col" : "inline-flex flex-col"}>
      <button
        onClick={create}
        disabled={loading}
        className={`rounded-full px-4 py-2 text-center text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 ${wide ? "w-full" : ""} ${className}`}
        style={{ backgroundColor: "#2563EB" }}
      >
        {loading ? "Membuat..." : label}
      </button>
      {error && <span className="mt-1 text-xs text-red-600">{error}</span>}
    </span>
  );
}
