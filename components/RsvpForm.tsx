"use client";

import { useState } from "react";
import type { InvitationDict } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import { useConfirm } from "@/components/ConfirmProvider";

export default function RsvpForm({
  slug,
  color,
  dict,
  variant = "klasik",
  displayFontFamily,
}: {
  slug: string;
  color: string;
  dict?: InvitationDict;
  // Bentuk form mengikuti layout tema undangan.
  variant?: "klasik" | "modern" | "botanikal";
  displayFontFamily?: string;
}) {
  const cardRadius = variant === "modern" ? "rounded-none" : variant === "botanikal" ? "rounded-3xl" : "rounded-2xl";
  const inputRadius = variant === "modern" ? "rounded-none" : variant === "botanikal" ? "rounded-xl" : "rounded-lg";
  const btnCls =
    variant === "modern"
      ? "w-full rounded-none py-3 text-sm font-semibold uppercase tracking-widest text-white"
      : "w-full rounded-full py-3 text-sm font-semibold text-white";
  const t = dict ?? getDict("id");
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("hadir");
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await confirm({
      title: "Kirim konfirmasi & ucapan?",
      message: `Kehadiran atas nama “${name.trim()}” beserta ucapan Anda akan dikirim ke mempelai. Pastikan nama dan pilihan kehadiran sudah benar.`,
      confirmLabel: "Ya, Kirim",
    });
    if (!ok) return;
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
      <div className={`border border-stone-200 bg-white p-6 text-center ${cardRadius}`}>
        <p className="text-xl" style={displayFontFamily ? { fontFamily: displayFontFamily } : undefined}>{t.formThankYouTitle.replace("{name}", name)}</p>
        <p className="mt-1 text-sm text-stone-500">
          {t.formThankYouText}
        </p>
      </div>
    );
  }

  const inputCls =
    `w-full border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800 ${inputRadius}`;
  return (
    <form onSubmit={submit} className={`space-y-3 border border-stone-200 bg-white p-5 text-left shadow-sm ${cardRadius}`}>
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
        className={btnCls}
        style={{ backgroundColor: color }}
      >
        {t.formSubmit}
      </button>
    </form>
  );
}
