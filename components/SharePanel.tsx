"use client";

import { useState } from "react";

// Fase B — panel bagikan tautan per-tamu. Tautan berisi ?to=Nama&k=<key>;
// key adalah HMAC server atas ID undangan sehingga tautan tamu melewati
// gerbang PIN (bila PIN dipasang) dan nama tamu tercatat saat dibuka.
export default function SharePanel({
  slug,
  guestKeyValue,
}: {
  slug: string;
  guestKeyValue: string;
}) {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = name.trim()
    ? `${origin}/invitation/${slug}?to=${encodeURIComponent(name.trim())}&k=${guestKeyValue}`
    : `${origin}/invitation/${slug}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(
    `Undangan Pernikahan — silakan buka di sini: ${link}`
  )}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
      <p className="text-sm font-semibold">Bagikan ke Tamu</p>
      <p className="mt-1 text-xs text-stone-500">
        Isi nama tamu untuk membuat tautan khusus: namanya tampil di sampul
        undangan, tercatat saat dibuka, dan melewati PIN bila undanganmu
        dipasangi PIN.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama tamu, cth: Budi Santoso"
          className="w-full rounded-full border border-stone-300 bg-white px-4 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button
            onClick={copy}
            className="whitespace-nowrap rounded-full border border-gold px-4 py-2 text-sm font-medium text-gold hover:bg-amber-50"
          >
            {copied ? "✓ Tersalin!" : "Salin Tautan"}
          </button>
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="whitespace-nowrap rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white"
          >
            WhatsApp
          </a>
        </div>
      </div>
      <p className="mt-2 break-all text-xs text-stone-400">{link}</p>
    </div>
  );
}
