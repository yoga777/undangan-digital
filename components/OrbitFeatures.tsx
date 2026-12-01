"use client";

import { useEffect, useRef, useState } from "react";

// Section "Semua Sudah Termasuk" versi Orbiting Cards — dibangun mengikuti
// PENGUKURAN PIXEL section "The Struggle" di veloxthemes.com (viewport
// 1919×998): latar #F1F1F1; wrapper pin 2,62× tinggi viewport; label 14px
// #5E5E5E 16px di atas judul; judul sans bold #0A0A0A ±40px/1.2; orbit
// berpusat di tengah layar (jari-jari 23,4% lebar × 24,3% tinggi viewport);
// kartu putih 414px radius ±22px padding ±38px, ikon garis 32px tanpa kotak,
// judul kartu 24px bold, isi 19px/33px #5E5E5E menjorok 101px dari kiri kartu
// (sejajar judul), celah judul→isi 28px, bayangan sangat tipis.
// Gerak: radius 0 di awal pin, penuh pada 20% scroll, lalu TETAP sampai pin
// selesai (tidak menyusut di akhir); kartu depan (bawah) skala 1 tajam,
// samping bawah ±0,85, samping atas ±0,63, belakang ±0,51; hanya kartu depan
// yang tajam — sisanya blur kuat; kartu berikutnya datang dari kiri.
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

function CardFace({ title, desc, icon }: OrbitFeature) {
  return (
    <div className="w-full rounded-[22px] bg-white px-6 py-7 shadow-[0_4px_16px_rgba(0,0,0,0.06)] sm:px-[39px] sm:py-[38px]">
      <div className="flex items-start gap-5 sm:gap-[30px]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          className="mt-[1px] h-7 w-7 shrink-0 text-[#0a0a0a] sm:h-8 sm:w-8"
          aria-hidden="true"
        >
          {ICONS[icon] ?? ICONS.heart}
        </svg>
        <h3 className="font-sans text-xl font-bold leading-tight tracking-tight text-[#0a0a0a] sm:text-2xl">{title}</h3>
      </div>
      <p className="mt-5 pl-[52px] text-[17px] leading-[28px] text-[#5e5e5e] sm:mt-7 sm:pl-[62px] sm:text-[19px] sm:leading-[33px]">{desc}</p>
    </div>
  );
}

function Heading() {
  return (
    <>
      <p className="text-center text-sm font-medium text-[#5e5e5e]">
        Satu tautan untuk semua tamu. Ini yang kamu dapat, dan di paket mana tersedia.
      </p>
      <h2 className="mt-4 text-center font-sans text-4xl font-bold leading-[1.2] tracking-tight text-[#0a0a0a] sm:text-[40px]">
        Semua Sudah Termasuk
      </h2>
    </>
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
    const sticky = wrap.firstElementChild as HTMLElement | null;

    // Kehalusan ala sumbernya (Framer): progres scroll tidak ditempel 1:1,
    // melainkan dikejar dengan pegas (spring) setiap frame — kartu meluncur
    // dengan inersia dan berhenti perlahan, tidak menyentak mengikuti
    // scroll yang kasar. Loop rAF hanya bekerja saat section dekat layar.
    let target = 0;
    let display = -1; // -1 = belum pernah digambar
    let raf = 0;
    let alive = true;

    const measure = () => {
      const r = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height - vh;
      target = total > 0 ? Math.max(-0.05, Math.min(1.3, -r.top / total)) : 0;
      return r;
    };

    const draw = (p: number) => {
      const vw = window.innerWidth;
      const vh = sticky ? sticky.clientHeight : window.innerHeight;
      const active = p * 5.2; // tidak di-clamp: rotasi jalan terus saat keluar
      const g = Math.max(0, Math.min(1, p / 0.18));
      const grow = g * g * (3 - 2 * g);
      const rf = grow;
      // Fase keluar (terukur di sumber): setelah pin lepas, selama ±0,40 vh
      // scroll berikutnya sebaran horizontal membesar ±50%, vertikal ±32%,
      // dan semua kartu memudar sampai hilang — judul tidak ikut memudar,
      // ia bergeser kaku mengikuti scroll seperti sticky yang lepas.
      const total = wrap.getBoundingClientRect().height - window.innerHeight;
      const exitVh = total > 0 ? Math.max(0, (p - 1) * total) / window.innerHeight : 0;
      const exitFrac = Math.max(0, Math.min(1, exitVh / 0.4));
      const exitFade = 1 - exitFrac;
      const rx = Math.min(vw * 0.234, 460) * (1 + 0.6 * exitFrac);
      const ry = vh * 0.243 * (1 + 0.38 * exitFrac);
      const fadeIn = Math.min(1, rf * 1.5);
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = ((active - i) / n) * Math.PI * 2;
        const depth = (Math.cos(a) + 1) / 2;
        const stackX = (i - (n - 1) / 2) * 7 * (1 - rf);
        const stackY = i * 2.5 * (1 - rf);
        const x = rx * Math.sin(a) * rf + stackX;
        const y = ry * Math.cos(a) * rf + stackY;
        const scale = (0.52 + 0.48 * depth) * (0.45 + 0.55 * rf);
        const blur = Math.pow(1 - depth, 0.7) * 10 * rf + exitFrac * 7;
        const opacity = (0.12 + 0.88 * Math.pow(depth, 1.5)) * fadeIn * exitFade;
        el.style.transform =
          `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none";
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = String(Math.round(depth * 40));
      });
      if (headRef.current) {
        headRef.current.style.opacity = (0.25 + 0.75 * grow).toFixed(2);
        headRef.current.style.transform = `translateY(calc(-50% + ${((1 - grow) * 30).toFixed(1)}px))`;
      }
    };

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      const r = measure();
      const vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 2) return; // jauh dari layar: diam
      if (display < 0) display = target;
      const diff = target - display;
      if (Math.abs(diff) < 0.00005) {
        if (display !== target) {
          display = target;
          draw(display);
        }
        return;
      }
      display += diff * 0.135; // pegas: kejar target dengan redaman
      draw(display);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [n]);

  if (reduced) {
    return (
      <section className="border-t border-stone-200 bg-[#f1f1f1] dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <Heading />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title}>
                <CardFace {...f} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="border-t border-stone-200 bg-[#f1f1f1] dark:bg-slate-900">
      <div ref={wrapRef} className="relative" style={{ height: "262vh" }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div
            ref={headRef}
            className="absolute inset-x-0 top-[47%] z-50 px-4 will-change-[opacity,transform] sm:top-1/2"
            style={{ transform: "translateY(calc(-50% + 30px))", opacity: 0.25 }}
          >
            <Heading />
          </div>
          <div className="absolute left-1/2 top-[52%] h-0 w-0 sm:top-1/2">
            {features.map((f, i) => (
              <div
                key={f.title}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute left-0 top-0 w-[min(414px,88vw)] will-change-[transform,filter,opacity] [backface-visibility:hidden]"
                style={{ opacity: 0 }}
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
