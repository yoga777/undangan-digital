"use client";

import { useEffect, useRef, useState } from "react";

// Section "Semua Sudah Termasuk" versi Orbiting Cards ala Velox:
// section tertahan (sticky) selama area scroll panjang; kartu-kartu fitur
// MENGORBIT pada elips mengelilingi judul — kartu tetap tegak, yang berubah
// hanya posisi, skala, blur, dan opasitas. Depan = bawah (tajam, penuh),
// belakang = atas (kecil, blur, pudar). Judul memudar masuk lalu tajam.
export type OrbitFeature = { title: string; desc: string; label: string; icon: string };

const ICONS: Record<string, React.ReactNode> = {
  user: (
    <>
      <circle cx="11" cy="8" r="3.5" />
      <path d="M5 20c.7-3.2 3-5 6-5 1.2 0 2.3.3 3.2.8" strokeLinecap="round" />
      <path d="M15.5 12.5l6 6M21.5 12.5l-6 6" strokeLinecap="round" transform="translate(-1.5 1.5) scale(0.85)" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M8.5 13.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  chat: (
    <>
      <path d="M20 12a8 8 0 1 1-3.5-6.6L20 5l-.6 3.4c.4 1.1.6 2.3.6 3.6z" strokeLinejoin="round" />
      <path d="M12 15.2s-2.6-1.5-2.6-3.1c0-.9 1-1.5 1.7-.9l.9.8.9-.8c.7-.6 1.7 0 1.7.9 0 1.6-2.6 3.1-2.6 3.1z" strokeLinejoin="round" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
      <circle cx="12" cy="15" r="2.4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M16.5 15h.01" strokeLinecap="round" strokeWidth="2.2" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M4 18l5-5 3 3 3.5-3.5L20 17" strokeLinejoin="round" />
    </>
  ),
  heart: (
    <path
      d="M12 20.5S4 15.3 4 9.6C4 7 6 5 8.4 5c1.5 0 2.9.8 3.6 2 .7-1.2 2.1-2 3.6-2C18 5 20 7 20 9.6c0 5.7-8 10.9-8 10.9z"
      strokeLinejoin="round"
    />
  ),
  music: (
    <>
      <path d="M9 18.5V6l10-2v11.5" strokeLinejoin="round" />
      <circle cx="6.5" cy="18.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 1 1 8 0v2.5" />
      <path d="M12 14.5v2" strokeLinecap="round" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12.5" rx="2" />
      <path d="M12 20.5v-3.5M8.5 20.5h7" strokeLinecap="round" />
      <path d="M10.2 8.3l4.3 2.7-4.3 2.7z" strokeLinejoin="round" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M4 7.5l8 6 8-6" strokeLinejoin="round" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

function CardFace({ title, desc, label, icon }: OrbitFeature) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[22px] border border-stone-900/5 bg-white p-6 shadow-[0_18px_50px_-12px_rgba(28,25,23,0.25)] sm:p-7">
      <div className="flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-stone-300 text-stone-900">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6" aria-hidden="true">
            {ICONS[icon] ?? ICONS.heart}
          </svg>
        </span>
        <div className="min-w-0">
          <h3 className="font-sans text-lg font-bold leading-snug tracking-tight text-stone-900">{title}</h3>
          <span className="mt-1 inline-block text-[11px] font-semibold uppercase tracking-wide text-stone-400">{label}</span>
        </div>
      </div>
      <p className="mt-3 line-clamp-3 pl-14 text-[15px] leading-relaxed text-stone-500">{desc}</p>
    </div>
  );
}

export default function OrbitFeatures({ features }: { features: OrbitFeature[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [reduced, setReduced] = useState(false);
  const n = features.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }
    const wrap = wrapRef.current;
    if (!wrap) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const r = wrap.getBoundingClientRect();
      const total = r.height - vh;
      const p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
      const active = p * n;
      const mobile = vw < 640;
      const rx = mobile ? vw * 0.78 : Math.min(vw * 0.34, 470);
      const ry = mobile ? vh * 0.155 : vh * 0.21;
      // Fase berkumpul–menyebar seperti sumbernya: kartu mulai menumpuk di
      // tengah, menyebar ke orbit penuh saat scroll berjalan, lalu berkumpul
      // lagi menjelang section dilepas.
      const edge = Math.min(p / 0.18, (1 - p) / 0.18, 1);
      const eased = edge * edge * (3 - 2 * edge);
      const rf = 0.05 + 0.95 * Math.max(0, eased); // faktor radius orbit
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = ((i - active) / n) * Math.PI * 2; // 0 = depan (bawah)
        const depth = (Math.cos(a) + 1) / 2; // 1 depan, 0 belakang
        const stackX = (i - (n - 1) / 2) * 7 * (1 - rf);
        const stackY = i * 2.5 * (1 - rf);
        const x = rx * Math.sin(a) * rf + stackX;
        const y = ry * Math.cos(a) * rf + stackY;
        const scale = (0.52 + 0.48 * depth) * (0.45 + 0.55 * rf);
        const blur = (1 - depth) * 7;
        const opacity = 0.12 + 0.88 * Math.pow(depth, 1.5);
        el.style.transform =
          `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none";
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = String(Math.round(depth * 40));
      });
      if (headRef.current) {
        const enter = r.top > 0 ? Math.max(0, 1 - r.top / vh) : 1;
        headRef.current.style.opacity = (0.3 + 0.7 * enter).toFixed(2);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [n]);

  const heading = (
    <>
      <h2 className="text-center font-sans text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl">
        Semua Sudah Termasuk
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-center text-[15px] text-stone-500 sm:text-base">
        Satu tautan untuk semua tamu. Ini yang kamu dapat, dan di paket mana tersedia.
      </p>
    </>
  );

  if (reduced) {
    return (
      <section className="border-t border-stone-200 bg-[#f2f2f2] dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          {heading}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="min-h-[150px]">
                <CardFace {...f} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="border-t border-stone-200 bg-[#f2f2f2] dark:bg-slate-900">
      <div ref={wrapRef} className="relative" style={{ height: `${100 + n * 35}vh` }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div ref={headRef} className="absolute inset-x-0 top-[13%] z-30 px-4 will-change-[opacity]">
            {heading}
          </div>
          <div className="absolute left-1/2 top-[59%] h-0 w-0 sm:top-[57%]">
            {features.map((f, i) => (
              <div
                key={f.title}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute left-0 top-0 h-[214px] w-[310px] will-change-transform sm:h-[206px] sm:w-[360px]"
              >
                <CardFace {...f} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
