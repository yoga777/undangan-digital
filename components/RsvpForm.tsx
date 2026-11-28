"use client";

import { useState } from "react";
import type { InvitationDict } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";

export default function RsvpForm({
  slug,
  color,
  dict,
}: {
  slug: string;
  color: string;
  dict?: InvitationDict;
}) {
  const t = dict ?? getDict("id");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("hadir");
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/invitations/by-slug/${slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: name,
        attendanceStatus: status,
        guestCount: count,
        message,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? t.formErrorFallback);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center">
        <p className="font-display text-xl">{t.formThankYouTitle.replace("{name}", name)}</p>
        <p className="mt-1 text-sm text-stone-500">
          {t.formThankYouText}
        </p>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm">
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">{t.formName}</label>
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder={t.formNamePlaceholder} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">{t.formAttendance}</label>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="hadir">{t.formAttendYes}</option>
            <option value="tidak_hadir">{t.formAttendNo}</option>
            <option value="ragu">{t.formAttendMaybe}</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">{t.formGuestCount}</label>
          <input className={inputCls} type="number" min={1} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">{t.formMessage}</label>
        <textarea className={inputCls} rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.formMessagePlaceholder} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="w-full rounded-full py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: color }}
      >
        {t.formSubmit}
      </button>
    </form>
  );
}
