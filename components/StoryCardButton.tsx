"use client";

import { useState } from "react";
import type { Invitation, InvitationTemplate } from "@/lib/types";
import { formatDateID } from "@/lib/format";

// Fase C — Video Story versi gambar: membuat kartu 9:16 (1080×1920) di
// browser lewat canvas untuk dibagikan ke Status WA / Reels / TikTok.
// Latar memakai warna template; foto pertama (galeri/mempelai) digambar
// redup bila berhasil dimuat (CORS), selain itu warna polos.
export default function StoryCardButton({
  invitation,
  template,
}: {
  invitation: Invitation;
  template: InvitationTemplate;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const c = invitation.content;
      const primary = invitation.design.primaryColor || template.config.primaryColor;
      const bg = template.config.backgroundColor;
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas tidak didukung browser ini.");

      // Latar dasar warna template.
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Foto latar redup (opsional).
      const photoUrl = c.gallery[0] || c.groomPhoto || c.bridePhoto || "";
      if (photoUrl) {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const im = new Image();
            im.crossOrigin = "anonymous";
            im.onload = () => resolve(im);
            im.onerror = () => reject(new Error("gambar gagal dimuat"));
            im.src = photoUrl;
          });
          const scale = Math.max(W / img.width, H / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
          ctx.restore();
          // Lapisan warna agar teks tetap terbaca.
          ctx.fillStyle = bg;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = 1;
        } catch {
          /* abaikan — lanjut dengan warna polos */
        }
      }

      // Bingkai ganda warna utama.
      ctx.strokeStyle = primary;
      ctx.lineWidth = 6;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 72, W - 144, H - 144);

      const centerX = W / 2;
      ctx.textAlign = "center";
      ctx.fillStyle = primary;

      // "The Wedding Of"
      ctx.font = "600 44px Georgia, 'Times New Roman', serif";
      ctx.fillText("T H E   W E D D I N G   O F", centerX, 420);

      // Nama mempelai (ukuran menyesuaikan panjang).
      const groom = c.groomNickname || c.groomName || "Mempelai Pria";
      const bride = c.brideNickname || c.brideName || "Mempelai Wanita";
      const fitFont = (text: string, max: number, weight = "") => {
        let size = max;
        while (size > 40) {
          ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
          if (ctx.measureText(text).width <= W - 240) break;
          size -= 8;
        }
        return size;
      };
      let y = 640;
      ctx.font = `${fitFont(groom, 150)}px Georgia, 'Times New Roman', serif`;
      ctx.fillText(groom, centerX, y);
      y += 130;
      ctx.font = "italic 90px Georgia, 'Times New Roman', serif";
      ctx.fillText("&", centerX, y);
      y += 170;
      ctx.font = `${fitFont(bride, 150)}px Georgia, 'Times New Roman', serif`;
      ctx.fillText(bride, centerX, y);

      // Tanggal acara.
      const dateIso = c.receptionDate || c.akadDate;
      if (dateIso) {
        ctx.fillStyle = template.config.textColor;
        ctx.font = "52px Georgia, 'Times New Roman', serif";
        ctx.fillText(formatDateID(dateIso), centerX, y + 190);
      }

      // Footer platform.
      ctx.fillStyle = template.config.textColor;
      ctx.font = "36px Georgia, 'Times New Roman', serif";
      ctx.globalAlpha = 0.75;
      ctx.fillText("UndanganKita", centerX, H - 130);
      ctx.globalAlpha = 1;

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Gagal membuat gambar.");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `story-${invitation.slug}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membuat gambar story.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={generate}
        disabled={busy}
        className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold disabled:opacity-50"
      >
        {busy ? "Membuat Gambar…" : "Unduh Gambar Story (9:16)"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
