"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

export default function AdminInvitationActions({
  invitationId,
  status,
}: {
  invitationId: string;
  status: string;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);

  async function act(action: string) {
    const labels: Record<string, { title: string; message: string; confirmLabel: string; danger?: boolean }> = {
      suspend: {
        title: "Nonaktifkan undangan ini?",
        message: "Undangan tidak akan bisa dibuka publik sampai diaktifkan kembali.",
        confirmLabel: "Ya, Nonaktifkan",
        danger: true,
      },
      activate: {
        title: "Aktifkan kembali undangan ini?",
        message: "Undangan kembali bisa dibuka publik sesuai masa aktifnya.",
        confirmLabel: "Ya, Aktifkan",
      },
      extend30: {
        title: "Perpanjang masa aktif 30 hari?",
        message: "Masa aktif undangan ini akan ditambah 30 hari dari tanggal berakhir saat ini.",
        confirmLabel: "Ya, Perpanjang",
      },
    };
    const ok = await confirm(
      labels[action] ?? { title: "Lanjutkan tindakan ini?", message: "", confirmLabel: "Ya, Lanjutkan" }
    );
    if (!ok) return;
    setBusy(true);
    await fetch(`/api/admin/invitations/${invitationId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    router.refresh();
  }

  const btn = "rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold disabled:opacity-40";
  return (
    <span className="flex flex-wrap gap-1.5">
      {status !== "suspended" ? (
        <button className={btn} disabled={busy} onClick={() => act("suspend")}>Suspend</button>
      ) : (
        <button className={btn} disabled={busy} onClick={() => act("activate")}>Aktifkan</button>
      )}
      <button className={btn} disabled={busy} onClick={() => act("extend30")}>+30 Hari</button>
    </span>
  );
}
