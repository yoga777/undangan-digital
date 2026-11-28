"use client";

import { use, useEffect, useState } from "react";

// Fase C — Layar Sapa tamu untuk TV/proyektor di area penerima tamu.
// Melakukan polling daftar check-in tiap 5 detik: nama tamu yang terakhir
// check-in tampil sangat besar, diikuti daftar tamu yang sudah hadir.
interface RecentGuest {
  name: string;
  group: string;
  checkedInAt: string | null;
}

interface SapaData {
  total: number;
  recent: RecentGuest[];
  coupleTitle: string;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
}

export default function SapaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<SapaData | null>(null);
  const [error, setError] = useState(false);
  const [highlightKey, setHighlightKey] = useState(0);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch(`/api/invitations/by-slug/${slug}/checkin`, { cache: "no-store" });
        if (!res.ok) {
          if (alive) setError(true);
          return;
        }
        const json = (await res.json()) as SapaData;
        if (!alive) return;
        setError(false);
        setData((prev) => {
          const prevTop = prev?.recent?.[0];
          const nextTop = json.recent?.[0];
          if (
            nextTop &&
            (!prevTop || prevTop.name !== nextTop.name || prevTop.checkedInAt !== nextTop.checkedInAt)
          ) {
            setHighlightKey((k) => k + 1);
          }
          return json;
        });
      } catch {
        /* abaikan kegagalan polling sesaat */
      }
    }
    load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [slug]);

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B1220] px-6 text-center text-slate-200">
        <h1 className="font-display text-3xl">Layar Sapa Tidak Tersedia</h1>
        <p className="mt-2 max-w-md text-slate-400">Undangan ini belum dipublikasikan atau sudah tidak aktif.</p>
      </div>
    );
  }

  const bg = data?.backgroundColor ?? "#FAF6EF";
  const fg = data?.textColor ?? "#2B2622";
  const primary = data?.primaryColor ?? "#2563EB";
  const latest = data?.recent?.[0] ?? null;
  const rest = data?.recent?.slice(1) ?? [];

  return (
    <div
      className="template-surface flex min-h-[100dvh] flex-col items-center px-6 py-10 text-center"
      style={{ backgroundColor: bg, color: fg }}
    >
      <p className="text-xs uppercase tracking-[0.4em] text-stone-500">Selamat Datang di Pernikahan</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl" style={{ color: primary }}>
        {data?.coupleTitle ?? "…"}
      </h1>

      <div className="flex w-full flex-1 flex-col items-center justify-center">
        {latest ? (
          <div key={highlightKey} className="animate-pulse-once">
            <p className="text-sm uppercase tracking-[0.3em] text-stone-500">Baru Saja Hadir</p>
            <p className="mt-4 font-display text-6xl leading-tight sm:text-8xl" style={{ color: primary }}>
              {latest.name}
            </p>
            {latest.group && <p className="mt-3 text-xl text-stone-500">{latest.group}</p>}
          </div>
        ) : (
          <p className="max-w-xl text-xl text-stone-500">
            Menunggu tamu pertama check-in. Pindai QR pada undangan untuk tercatat hadir di layar ini.
          </p>
        )}
      </div>

      <div className="w-full max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-stone-500">
          Total Hadir: {data?.total ?? 0} tamu
        </p>
        {rest.length > 0 && (
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {rest.map((g, i) => (
              <li key={i} className="rounded-full border border-stone-200 bg-white/70 px-4 py-1.5 text-sm text-stone-600">
                {g.name}
                {g.checkedInAt && (
                  <span className="ml-2 text-xs text-stone-400">
                    {new Date(g.checkedInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <style jsx>{`
        .animate-pulse-once {
          animation: sapa-pop 1.2s ease-out;
        }
        @keyframes sapa-pop {
          0% { opacity: 0; transform: scale(0.92); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
