"use client";

import { useState } from "react";

// Fase B — tombol salin nomor rekening/e-wallet di Amplop Digital.
export default function CopyButton({
  text,
  color,
  className = "rounded-full",
}: {
  text: string;
  color: string;
  className?: string; // bentuk tombol per layout tema
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback untuk browser lama / konteks non-secure.
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={copy}
      className={`mt-3 border px-4 py-1.5 text-xs font-semibold ${className}`}
      style={{ borderColor: color, color }}
    >
      {copied ? "✓ Tersalin!" : "Salin Nomor"}
    </button>
  );
}
