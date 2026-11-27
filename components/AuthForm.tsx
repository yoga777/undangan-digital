"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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
      setError(data.error ?? "Terjadi kesalahan.");
      return;
    }
    router.push(data.user?.role === "admin" ? "/admin" : "/dashboard");
    router.refresh();
  }

  const inputCls = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      {mode === "register" && (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium">Nama Lengkap</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required placeholder="Nama Anda" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nomor WhatsApp</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" />
          </div>
        </>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="email@contoh.id" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Password</label>
        <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="Minimal 6 karakter" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="w-full rounded-full bg-gold py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {loading ? "Memproses..." : mode === "register" ? "Daftar" : "Masuk"}
      </button>
      <p className="text-center text-sm text-stone-500">
        {mode === "register" ? (
          <>Sudah punya akun? <Link href="/login" className="font-medium text-gold">Masuk</Link></>
        ) : (
          <>Belum punya akun? <Link href="/register" className="font-medium text-gold">Daftar</Link></>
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
