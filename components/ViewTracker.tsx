"use client";

import { useEffect, useRef } from "react";

// Fase B — lacak pembuka: mencatat satu view saat tamu membuka halaman
// publik undangan (nama dari parameter ?to= bila ada).
export default function ViewTracker({ slug, guestName }: { slug: string; guestName?: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    fetch(`/api/invitations/by-slug/${slug}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: guestName ?? "" }),
      keepalive: true,
    }).catch(() => {
      /* pelacakan tidak boleh mengganggu tamu */
    });
  }, [slug, guestName]);

  return null;
}
