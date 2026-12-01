"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useConfirm } from "@/components/ConfirmProvider";

// Fase C — Halaman check-in tamu (dibuka dari QR di meja penerima tamu /
// tautan kode). Menampilkan layar sambutan besar berisi nama tamu dan nama
// mempelai dengan warna template. Halaman ini TIDAK meminta PIN.
interface CheckinResult {
  name: string;
  group: string;
  alreadyCheckedIn: boolean;
  coupleTitle: string;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
}

function CheckinInner({ slug }: { slug: string }) {
  const confirm = useConfirm();
  const searchParams = useSearchParams();
  const kode = (searchParams.get("kode") ?? "").toUpperCase();
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [result, setResult] = useState<CheckinResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [manualCode, setManualCode] = useState("");

  async function doCheckin(code: string) {
    setState("loading");
    setErrorMsg("");
    try {
      const res = await fetch(`/api/invitations/by-slug/${slug}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error ?? "Kode tidak dikenal. Periksa kembali kode Anda.");
        setState("error");
        return;
      }
      setResult(data as CheckinResult);
      setState("ok");
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
      setState("error");
    }
  }

  useEffect(() => {
    if (kode) doCheckin(kode);
    else setState("error");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kode, slug]);

  // Check-in manual (kode diketik) wajib konfirmasi dulu. Alur otomatis dari
  // pindaian QR (?kode=) SENGAJA tetap instan tanpa modal — layar sapa harus
  // muncul seketika dan check-in bersifat idempoten (pindai ulang aman).
  async function manualCheckin(code: string) {
    const ok = await confirm({
      title: "Check-in dengan kode ini?",
      message: `Kehadiran untuk kode ${code} akan dicatat sekarang.`,
      confirmLabel: "Ya, Check-in",
    });
    if (!ok) return;
    doCheckin(code);
  }

  const bg = result?.backgroundColor ?? "#FAF6EF";
  const fg = result?.textColor ?? "#2B2622";
  const primary = result?.primaryColor ?? "#2563EB";

  return (
    <div
      className="template-surface flex min-h-[100dvh] flex-col items-center justify-center px-6 py-12 text-center"
      style={{ backgroundColor: bg, color: fg }}
    >
      {state === "loading" && (
        <>
          <p className="font-display text-4xl" style={{ color: primary }}>✿</p>
          <p className="mt-4 text-lg text-stone-500">Memproses check-in…</p>
        </>
      )}

      {state === "ok" && result && (
        <>
          <p className="text-xs uppercase tracking-[0.35em] text-stone-500">Selamat Datang</p>
          <h1 className="mt-6 font-display text-5xl leading-tight sm:text-7xl" style={{ color: primary }}>
            {result.name}
          </h1>
          {result.group && <p className="mt-3 text-lg text-stone-500">{result.group}</p>}
          <p className="mx-auto mt-8 max-w-md leading-relaxed text-stone-600">
            {result.alreadyCheckedIn
              ? "Anda sudah tercatat hadir sebelumnya. Selamat menikmati acara pernikahan"
              : "Kehadiran Anda sudah tercatat. Selamat menikmati acara pernikahan"}
          </p>
          <p className="mt-3 font-display text-3xl" style={{ color: primary }}>{result.coupleTitle}</p>
          <a
            href={`/invitation/${slug}`}
            className="mt-10 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: primary }}
          >
            Buka Undangan
          </a>
        </>
      )}

      {state === "error" && (
        <>
          <p className="font-display text-4xl text-red-500">✕</p>
          <h1 className="mt-4 font-display text-3xl">Check-in Belum Berhasil</h1>
          <p className="mt-2 max-w-md text-stone-500">
            {errorMsg || "Kode tamu tidak ditemukan. Masukkan kode 6 karakter yang tertera pada undangan Anda."}
          </p>
          <form
            className="mt-8 flex flex-wrap justify-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (manualCode.trim()) manualCheckin(manualCode.trim().toUpperCase());
            }}
          >
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              placeholder="KODE6"
              className="w-44 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-lg uppercase tracking-[0.3em] text-stone-800"
              aria-label="Kode tamu"
            />
            <button type="submit" className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white">
              Check-in
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function CheckinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <Suspense fallback={<div className="flex min-h-[100dvh] items-center justify-center text-stone-500">Memuat…</div>}>
      <CheckinInner slug={slug} />
    </Suspense>
  );
}
