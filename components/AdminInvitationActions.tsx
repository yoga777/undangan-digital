"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminInvitationActions({
  invitationId,
  status,
}: {
  invitationId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: string) {
    setBusy(true);
    await fetch(`/api/admin/invitations/${invitationId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    router.refresh();
  }

  const btn = "rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50 disabled:opacity-40";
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
