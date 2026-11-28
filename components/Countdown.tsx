"use client";

import { useEffect, useState } from "react";

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    hari: Math.floor(ms / 86400000),
    jam: Math.floor((ms / 3600000) % 24),
    menit: Math.floor((ms / 60000) % 60),
    detik: Math.floor((ms / 1000) % 60),
  };
}

export default function Countdown({
  targetISO,
  color,
  labels = ["Hari", "Jam", "Menit", "Detik"],
}: {
  targetISO: string;
  color: string;
  labels?: [string, string, string, string];
}) {
  const target = new Date(targetISO + "T00:00:00").getTime();
  const [t, setT] = useState(() => diff(target));
  useEffect(() => {
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  const cells = [
    { v: t.hari, l: labels[0] },
    { v: t.jam, l: labels[1] },
    { v: t.menit, l: labels[2] },
    { v: t.detik, l: labels[3] },
  ];
  return (
    <div className="flex justify-center gap-2 sm:gap-3">
      {cells.map((c) => (
        <div
          key={c.l}
          className="w-16 rounded-xl px-2 py-3 text-center text-white sm:w-20"
          style={{ backgroundColor: color }}
        >
          <div className="font-display text-2xl font-semibold">{String(c.v).padStart(2, "0")}</div>
          <div className="text-[11px] uppercase tracking-widest opacity-90">{c.l}</div>
        </div>
      ))}
    </div>
  );
}
