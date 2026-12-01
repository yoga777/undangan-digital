"use client";

import { useEffect, useRef, useState } from "react";

// Pola section Velox "The Struggle": judul pernyataan + setumpuk kartu masalah
// yang BERPUTAR mengikuti scroll. Section ditahan (sticky) selama area scroll
// yang panjang; progres scroll menentukan kartu mana yang di depan — kartu di
// belakang tampak miring, mengecil, dan blur di sisi kiri/kanan seperti aslinya.
const CARDS: { title: string; desc: string; icon: React.ReactNode }[] = [
  {
    title: "Semua Undangan Terlihat Sama",
    desc: "Template pasaran dipakai ribuan pasangan. Undanganmu terasa generik — bukan seperti kalian.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18" />
        <path d="M6.5 6.5h.01M10 6.5h.01" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "Nama Tamu Keliru & Tertukar",
    desc: "Satu tautan untuk semua orang, atau salin-tempel satu per satu. Satu nama salah, kesan personalnya hilang.",
    icon: (
      <>
        <circle cx="10" cy="8" r="3.5" />
        <path d="M4.5 19.5c.6-3 2.8-4.5 5.5-4.5 1.5 0 2.8.5 3.8 1.4" strokeLinecap="round" />
        <path d="M15.5 15.5l4 4M19.5 15.5l-4 4" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "RSVP Tenggelam di Chat",
    desc: "Konfirmasi hadir menumpuk di WhatsApp. Merecap siapa yang datang dan berapa orang harus dihitung manual.",
    icon: (
      <>
        <path d="M20 12a8 8 0 1 1-3.5-6.6L20 5l-.6 3.4c.4 1.1.6 2.3.6 3.6z" strokeLinejoin="round" />
        <path d="M8 11h8M8 14.5h5" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "Cetak Undangan Mahal & Lama",
    desc: "Ratusan undangan fisik butuh biaya besar dan waktu berminggu-minggu. Alamat salah, undangan tidak sampai.",
    icon: (
      <>
        <path d="M6 9V4h12v5" />
        <rect x="3" y="9" width="18" height="8" rx="2" />
        <path d="M6 14h12v6H6z" />
        <path d="M17.5 12h.01" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "Tidak Tahu Siapa Sudah Membuka",
    desc: "Undangan terlanjur disebar, tapi kamu tidak tahu siapa yang sudah menerima dan membacanya.",
    icon: (
      <>
        <path d="M3 12c2.5-4 5.7-6 9-6 1.2 0 2.4.3 3.5.8M21 12c-2.5 4-5.7 6-9 6-1.2 0-2.4-.3-3.5-.8" strokeLinecap="round" />
        <path d="M4 4l16 16" strokeLinecap="round" />
      </>
    ),
  },
];

function CardFace({ title, desc, icon }: (typeof CARDS)[number]) {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/5 sm:p-7">
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-ink">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6" aria-hidden="true">
            {icon}
          </svg>
        </span>
        <h3 className="font-display text-xl leading-snug sm:text-2xl">{title}</h3>
      </div>
      <p className="mt-4 leading-relaxed text-stone-500">{desc}</p>
    </div>
  );
}

function Headline() {
  return (
    <div className="px-4 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Yang Sering Terjadi</p>
      <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl leading-tight sm:text-5xl">
        Menyebar undangan itu mudah.
        <span className="mt-1 block text-gold">Membuat tamu merasa dihargai, itu yang sulit.</span>
      </h2>
    </div>
  );
}

export default function StruggleRotate() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [reduced, setReduced] = useState(false);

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
      const vh = window.innerHeight;
      const r = wrap.getBoundingClientRect();
      const total = r.height - vh;
      const p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
      const active = p * (CARDS.length - 1);
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = i - active;
        const ad = Math.abs(d);
        el.style.transform =
          `translateX(${(d * 58).toFixed(1)}%) translateY(${(ad * 14).toFixed(1)}px) ` +
          `rotate(${(d * 5).toFixed(2)}deg) scale(${(1 - Math.min(ad, 2) * 0.07).toFixed(3)})`;
        el.style.filter = `blur(${(Math.min(ad, 2) * 2.2).toFixed(1)}px)`;
        el.style.opacity = String(Math.max(0, 1 - Math.max(0, ad - 1.25) * 1.1));
        el.style.zIndex = String(100 - Math.round(ad * 10));
      });
      const front = Math.round(active);
      dotRefs.current.forEach((el, i) => {
        if (el) el.style.opacity = i === front ? "1" : "0.3";
      });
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
  }, []);

  if (reduced) {
    return (
      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <Headline />
          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
            {CARDS.map((c) => (
              <div key={c.title} className="relative">
                <CardFace {...c} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="border-t border-stone-200 bg-white">
      <div ref={wrapRef} className="relative" style={{ height: "340vh" }}>
        <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden">
          <Headline />
          <div className="relative mx-auto mt-10 h-[240px] w-full max-w-xl px-4 sm:mt-12 sm:h-[230px]">
            {CARDS.map((c, i) => (
              <div
                key={c.title}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute inset-x-4 top-0 h-full will-change-transform sm:inset-x-0"
                style={{ zIndex: 100 - i * 10 }}
              >
                <CardFace {...c} />
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-2" aria-hidden="true">
            {CARDS.map((c, i) => (
              <span
                key={c.title}
                ref={(el) => {
                  dotRefs.current[i] = el;
                }}
                className="h-2 w-2 rounded-full bg-gold"
                style={{ opacity: i === 0 ? 1 : 0.3 }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
