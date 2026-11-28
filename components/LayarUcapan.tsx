"use client";

import { useEffect, useState } from "react";

interface Wish {
  guestName: string;
  message: string;
  createdAt: string;
}

// Fase B — Layar Ucapan hari H: menampilkan ucapan buku tamu bergantian
// secara fullscreen (untuk TV/proyektor gedung), polling ucapan baru
// setiap ±15 detik.
export default function LayarUcapan({
  slug,
  coupleTitle,
  initialWishes,
}: {
  slug: string;
  coupleTitle: string;
  initialWishes: Wish[];
}) {
  const [wishes, setWishes] = useState<Wish[]>(initialWishes);
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  // Polling ucapan baru.
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/invitations/by-slug/${slug}/guestbooks`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.wishes)) setWishes(data.wishes);
      } catch {
        /* abaikan kegagalan polling */
      }
    }, 15000);
    return () => clearInterval(t);
  }, [slug]);

  // Rotasi ucapan dengan efek fade.
  useEffect(() => {
    if (wishes.length <= 1) return;
    const t = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx((i) => (i + 1) % wishes.length);
        setVisible(true);
      }, 600);
    }, 6000);
    return () => clearInterval(t);
  }, [wishes.length]);

  const wish = wishes.length > 0 ? wishes[idx % wishes.length] : null;

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B1220] px-6 py-10 text-center text-slate-100">
      <p className="text-xs uppercase tracking-[0.4em] text-[#60A5FA]">Layar Ucapan</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl">{coupleTitle}</h1>
      <div
        className="mt-12 flex min-h-[220px] max-w-3xl flex-col items-center justify-center transition-opacity duration-500"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {wish ? (
          <>
            <p className="font-display text-3xl leading-snug sm:text-4xl">“{wish.message}”</p>
            <p className="mt-6 text-lg text-[#93C5FD]">— {wish.guestName}</p>
          </>
        ) : (
          <p className="max-w-xl text-lg text-slate-400">
            Belum ada ucapan yang masuk. Ucapan dari buku tamu akan tampil di
            layar ini secara bergantian.
          </p>
        )}
      </div>
      {wishes.length > 1 && (
        <div className="mt-10 flex gap-2">
          {wishes.slice(0, 20).map((_, i) => (
            <span
              key={i}
              className={`h-2 w-2 rounded-full ${i === idx % wishes.length ? "bg-[#60A5FA]" : "bg-slate-600"}`}
            />
          ))}
        </div>
      )}
      <p className="mt-8 text-xs text-slate-500">
        {wishes.length} ucapan masuk · layar diperbarui otomatis
      </p>
    </div>
  );
}
