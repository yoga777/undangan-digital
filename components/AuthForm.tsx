"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import GoogleButton from "./GoogleButton";
import Logo from "./Logo";
import PasswordInput from "./PasswordInput";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  // Tujuan setelah masuk (mis. kembali ke editor draft tamu). Hanya path
  // internal yang diawali "/" — selain itu abaikan demi keamanan.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const nextQuery = safeNext ? `?next=${encodeURIComponent(safeNext)}` : "";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Setelah register berhasil: tampilkan halaman "Cek email kamu".
  const [checkEmail, setCheckEmail] = useState<{ email: string; link: string | null; demo: boolean } | null>(null);
  // Login terblokir karena email belum diverifikasi.
  const [unverified, setUnverified] = useState<string | null>(null);
  const [resendLink, setResendLink] = useState<string | null>(null);
  const [resendNote, setResendNote] = useState("");
  const [resending, setResending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setUnverified(null);
    setResendLink(null);
    setResendNote("");
    setLoading(true);
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        mode === "register" ? { name, phone, email, password } : { email, password }
      ),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      if (data.code === "EMAIL_NOT_VERIFIED") {
        setUnverified(data.email ?? email);
      }
      setError(data.error ?? "Terjadi kesalahan.");
      return;
    }
    if (mode === "register" && data.needsVerification) {
      setCheckEmail({ email: data.email ?? email, link: data.verificationLink ?? null, demo: !!data.demoMode });
      return;
    }
    router.push(
      safeNext && data.user?.role !== "admin"
        ? safeNext
        : data.user?.role === "admin"
          ? "/admin"
          : "/dashboard"
    );
    router.refresh();
  }

  async function resend() {
    if (!unverified) return;
    setResending(true);
    setResendNote("");
    const res = await fetch("/api/auth/verify-email", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: unverified }),
    });
    const data = await res.json().catch(() => ({}));
    setResending(false);
    if (!res.ok) {
      setResendNote(data.error ?? "Gagal mengirim ulang tautan.");
      return;
    }
    if (data.alreadyVerified) {
      setResendNote("Email ini ternyata sudah terverifikasi. Silakan masuk lagi.");
      return;
    }
    if (data.verificationLink) setResendLink(data.verificationLink);
    setResendNote(
      data.demoMode
        ? "Tautan verifikasi baru dibuat (mode demo — tautannya tampil di bawah)."
        : "Tautan verifikasi baru sudah dikirim ke email kamu."
    );
  }

  const inputCls = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";

  if (checkEmail) {
    return (
      <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <div className="flex justify-center">
          <Logo href={null} size={40} />
        </div>
        <h2 className="font-display text-2xl">Cek Email Kamu</h2>
        <p className="text-sm leading-relaxed text-stone-600">
          Pendaftaran berhasil! Kami mengirim tautan verifikasi ke{" "}
          <strong>{checkEmail.email}</strong>. Buka tautan itu (berlaku 24 jam)
          untuk mengaktifkan akunmu, lalu masuk.
        </p>
        {checkEmail.demo && checkEmail.link && (
          <div className="rounded-lg bg-amber-50 px-3 py-3 text-left text-xs leading-relaxed text-amber-800">
            <p className="font-semibold">Mode demo — email sungguhan belum dikirim.</p>
            <p className="mt-1">
              Karena server email belum dikonfigurasi, ini tautan verifikasimu
              (mode demo):
            </p>
            <a href={checkEmail.link} className="mt-1 block break-all font-medium text-gold underline">
              {checkEmail.link}
            </a>
          </div>
        )}
        <Link href={`/login${nextQuery}`} className="inline-block rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white hover:opacity-90">
          Ke Halaman Masuk
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex justify-center pb-1">
        <Logo href={null} size={36} />
      </div>
      {mode === "register" && (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium">Nama Lengkap</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder="Nama Anda" autoComplete="name" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nomor WhatsApp</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" autoComplete="tel" />
          </div>
        </>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="email@contoh.id" autoComplete="email" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Password</label>
        <PasswordInput value={password} onChange={setPassword} autoComplete={mode === "register" ? "new-password" : "current-password"} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {unverified && (
        <div className="space-y-2 rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-800">
          <p className="font-medium">Email belum diverifikasi</p>
          <p className="text-xs leading-relaxed">
            Akun {unverified} belum aktif. Klik tombol di bawah untuk membuat
            tautan verifikasi baru.
          </p>
          <button
            type="button"
            onClick={resend}
            disabled={resending}
            className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {resending ? "Mengirim..." : "Kirim Ulang Tautan Verifikasi"}
          </button>
          {resendNote && <p className="text-xs">{resendNote}</p>}
          {resendLink && (
            <a href={resendLink} className="block break-all text-xs font-medium text-gold underline">
              {resendLink}
            </a>
          )}
        </div>
      )}
      <button disabled={loading} className="w-full rounded-full bg-gold py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {loading ? "Memproses..." : mode === "register" ? "Daftar" : "Masuk"}
      </button>
      <div className="flex items-center gap-3 text-xs text-stone-400">
        <span className="h-px flex-1 bg-stone-200" />
        atau
        <span className="h-px flex-1 bg-stone-200" />
      </div>
      <GoogleButton label={mode === "register" ? "Daftar dengan Google" : "Masuk dengan Google"} />
      <p className="text-center text-sm text-stone-500">
        {mode === "register" ? (
          <>Sudah punya akun? <Link href={`/login${nextQuery}`} className="font-medium text-gold">Masuk</Link></>
        ) : (
          <>Belum punya akun? <Link href={`/register${nextQuery}`} className="font-medium text-gold">Daftar</Link></>
        )}
      </p>
      {mode === "login" && (
        <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">
          Akun demo — User: user@demo.id / user123 · Admin: admin@demo.id / admin123
        </div>
      )}
    </form>
  );
}
