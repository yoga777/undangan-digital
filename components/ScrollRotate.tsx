"use client";

import { useEffect } from "react";

// Efek gaya Velox: section yang ditandai data-rotate berputar halus mengikuti
// posisi scroll — miring saat masuk dari bawah, tegak lurus di tengah layar,
// lalu miring berlawanan saat keluar ke atas. Murni transform (GPU), tanpa
// layout shift; nonaktif bila pengguna memilih reduced motion.
export default function ScrollRotate() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("section[data-rotate]")
    );
    if (!sections.length) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -240 || r.top > vh + 240) continue;
        const center = r.top + r.height / 2;
        // t: +1 saat pusat section di bawah layar, 0 di tengah, -1 di atas.
        const t = Math.max(
          -1,
          Math.min(1, (center - vh / 2) / (vh / 2 + r.height / 2))
        );
        const rx = (t * 5).toFixed(2);
        const rz = (t * -1.1).toFixed(2);
        el.style.transform = `perspective(1200px) rotateX(${rx}deg) rotate(${rz}deg)`;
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
      sections.forEach((el) => (el.style.transform = ""));
    };
  }, []);

  return null;
}
