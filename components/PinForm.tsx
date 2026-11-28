"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Fase B — gerbang PIN undangan privat. Konten undangan TIDAK dirender
// server sebelum PIN benar (atau tautan berkunci valid dipakai); form ini
// hanya memverifikasi PIN ke API yang memasang cookie akses bertanda tangan.
export default function PinForm({ slug, coupleTitle }: { slug: string; coupleTitle: string }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(`/api/invitations/by-slug/${slug}/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "PIN salah.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="template-surface flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF6EF] px-6 py-10 text-center text-stone-800">
      <p className="text-4xl text-gold">✿</p>
      <h1 className="mt-4 font-display text-3xl">Undangan Privat</h1>
      <p className="mt-2 max-w-md text-sm text-stone-500">
        Undangan <strong>{coupleTitle}</strong> dilindungi PIN. Masukkan PIN yang
        Anda terima dari mempelai untuk membukanya. Tautan khusus yang dibagikan
        langsung kepada Anda dapat membuka undangan ini tanpa PIN.
      </p>
      <form onSubmit={submit} className="mt-6 w-full max-w-xs space-y-3">
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="PIN 4–6 digit"
          className="w-full rounded-full border border-stone-300 bg-white px-4 py-3 text-center text-lg tracking-[0.4em]"
        />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading || pin.length < 4}
          className="w-full rounded-full bg-gold py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Memeriksa..." : "Buka Undangan"}
        </button>
      </form>
    </div>
  );
}
