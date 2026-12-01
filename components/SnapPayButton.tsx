"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

// ---------------------------------------------------------------------------
// Pembayaran Midtrans via POPUP Snap.js (permintaan pemilik: tanpa redirect
// halaman penuh ke vtweb). Token Snap dibuat server-side saat order dibuat
// (POST /api/orders) dan disimpan di record payment; komponen ini hanya
// membukanya sebagai popup. Aktivasi undangan TIDAK terjadi di sini —
// aktivasi hanya lewat webhook terverifikasi; callback popup hanya memberi
// tahu pengguna lalu mengarahkan ke Dashboard.
// Bila snap.js gagal dimuat (offline/adblock), tombol berubah menjadi
// tautan biasa ke redirect_url Midtrans agar pembayaran tetap mungkin.
// ---------------------------------------------------------------------------

// Tipe minimal Snap.js — dideklarasikan lokal agar build TypeScript strict
// lolos tanpa paket @types eksternal.
interface SnapPayResult {
  order_id?: string;
  transaction_status?: string;
  payment_type?: string;
  status_message?: string;
}

interface SnapCallbacks {
  onSuccess?: (result: SnapPayResult) => void;
  onPending?: (result: SnapPayResult) => void;
  onError?: (result: SnapPayResult) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks: SnapCallbacks) => void;
    };
  }
}

type Note = { kind: "info" | "success" | "error"; text: string } | null;

export default function SnapPayButton({
  snapToken,
  snapJsUrl,
  clientKey,
  redirectUrl,
}: {
  snapToken: string;
  snapJsUrl: string;
  clientKey: string;
  redirectUrl: string | null;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [scriptFailed, setScriptFailed] = useState(false);
  const [opening, setOpening] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const navigated = useRef(false);

  function goDashboard() {
    if (navigated.current) return;
    navigated.current = true;
    router.push("/dashboard");
    router.refresh();
  }

  async function pay() {
    // Konfirmasi modal kustom dulu — pola yang sama dengan PayDemoButton di
    // halaman ini (aturan pemilik: tindakan pembayaran wajib konfirmasi).
    const ok = await confirm({
      title: "Lanjutkan pembayaran?",
      message:
        "Popup pembayaran aman Midtrans akan dibuka. Selesaikan pembayaran di popup tersebut — undangan aktif otomatis begitu pembayaran terkonfirmasi.",
      confirmLabel: "Ya, Bayar",
    });
    if (!ok) return;

    // snap.js tidak tersedia (gagal dimuat) → jangan buat pembayaran mustahil:
    // pakai tautan redirect Midtrans sebagai cadangan.
    if (scriptFailed || typeof window === "undefined" || !window.snap) {
      if (redirectUrl) {
        window.location.href = redirectUrl;
      } else {
        setNote({
          kind: "error",
          text: "Popup pembayaran tidak dapat dimuat. Periksa koneksi Anda lalu muat ulang halaman ini.",
        });
      }
      return;
    }

    setNote(null);
    setOpening(true);
    window.snap.pay(snapToken, {
      onSuccess: () => {
        setOpening(false);
        setNote({
          kind: "success",
          text: "Pembayaran berhasil diterima. Aktivasi diproses otomatis — mengarahkan ke Dashboard…",
        });
        window.setTimeout(goDashboard, 1500);
      },
      onPending: () => {
        setOpening(false);
        setNote({
          kind: "info",
          text: "Pembayaran diterima dan menunggu penyelesaian/konfirmasi (mis. transfer virtual account). Status terkonfirmasi otomatis lewat notifikasi Midtrans — mengarahkan ke Dashboard…",
        });
        window.setTimeout(goDashboard, 2000);
      },
      onError: async (result) => {
        setOpening(false);
        await confirm({
          title: "Pembayaran gagal",
          message:
            result?.status_message ??
            "Midtrans melaporkan kegagalan pembayaran. Silakan coba lagi atau gunakan metode pembayaran lain di popup.",
          confirmLabel: "Mengerti",
          danger: true,
        });
        setNote({
          kind: "error",
          text: "Pembayaran terakhir gagal. Klik Bayar untuk membuka popup lagi.",
        });
      },
      onClose: () => {
        setOpening(false);
        setNote({
          kind: "info",
          text: "Popup ditutup sebelum pembayaran selesai — klik Bayar untuk membuka lagi. Pesanan Anda tetap tersimpan.",
        });
      },
    });
  }

  return (
    <div>
      <Script
        src={snapJsUrl}
        data-client-key={clientKey}
        strategy="afterInteractive"
        onError={() => setScriptFailed(true)}
      />
      {scriptFailed && redirectUrl ? (
        <div>
          <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Popup pembayaran tidak dapat dimuat di browser ini (koneksi atau
            pemblokir script). Gunakan tautan pembayaran Midtrans berikut:
          </p>
          <a
            href={redirectUrl}
            className="inline-block w-full rounded-full bg-gold py-3.5 text-center text-sm font-semibold text-white hover:opacity-90"
          >
            Bayar via Midtrans
          </a>
        </div>
      ) : (
        <button
          onClick={pay}
          disabled={opening}
          className="w-full rounded-full bg-gold py-3.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {opening ? "Membuka popup…" : "Bayar via Midtrans"}
        </button>
      )}
      {note && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            note.kind === "success"
              ? "bg-green-50 text-green-800"
              : note.kind === "error"
                ? "bg-red-50 text-red-700"
                : "bg-stone-100 text-stone-600"
          }`}
        >
          {note.text}
        </p>
      )}
    </div>
  );
}
