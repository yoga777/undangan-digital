"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";

function VerifyInner() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setState("error");
      setMessage("Tautan verifikasi tidak lengkap (token tidak ada). Minta tautan baru lewat halaman masuk.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setState("ok");
        } else {
          setState("error");
          setMessage(data.error ?? "Tautan verifikasi tidak valid.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Gagal menghubungi server. Coba buka lagi tautan verifikasinya.");
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-14 text-center">
      <div className="mb-6 flex justify-center">
        <Logo href={null} size={44} />
      </div>
      {state === "loading" && (
        <>
          <h1 className="font-display text-3xl">Memverifikasi Email…</h1>
          <p className="mt-3 text-sm text-stone-500">Sebentar ya, kami sedang memeriksa tautan verifikasimu.</p>
        </>
      )}
      {state === "ok" && (
        <>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-2xl text-white">✓</div>
          <h1 className="font-display text-3xl">Email Terverifikasi!</h1>
          <p className="mt-3 text-sm text-stone-600">
            Terima kasih, email kamu sudah terverifikasi. Sekarang kamu bisa masuk dan mulai membuat undangan.
          </p>
          <Link href="/login" className="mt-6 inline-block rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white hover:opacity-90">
            Masuk Sekarang
          </Link>
        </>
      )}
      {state === "error" && (
        <>
          <h1 className="font-display text-3xl">Verifikasi Gagal</h1>
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>
          <Link href="/login" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
            Ke Halaman Masuk
          </Link>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-14 text-center text-sm text-stone-500">Memuat…</div>}>
      <VerifyInner />
    </Suspense>
  );
}
