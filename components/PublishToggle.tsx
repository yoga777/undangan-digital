"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

export default function PublishToggle({
  invitationId,
  published,
  canPublish,
}: {
  invitationId: string;
  published: boolean;
  canPublish: boolean;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    const ok = await confirm(
      published
        ? {
            title: "Batalkan publikasi undangan?",
            message: "Undangan tidak lagi bisa dibuka tamu lewat tautan publik sampai diterbitkan kembali.",
            confirmLabel: "Ya, Batalkan Publikasi",
            danger: true,
          }
        : {
            title: "Publikasikan undangan?",
            message: "Undangan akan bisa dibuka oleh siapa pun yang memiliki tautannya.",
            confirmLabel: "Ya, Publikasikan",
          }
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/invitations/${invitationId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !published }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal mengubah status publikasi.");
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-end">
      <button
        onClick={toggle}
        disabled={busy || (!published && !canPublish)}
        className={`rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40 ${
          published ? "bg-stone-200 text-stone-700 hover:bg-stone-300" : "bg-gold text-white hover:opacity-90"
        }`}
      >
        {busy ? "..." : published ? "Batalkan Publikasi" : "Publikasikan"}
      </button>
      {error && <span className="mt-1 text-xs text-red-600">{error}</span>}
    </span>
  );
}
