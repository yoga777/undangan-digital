"use client";

import { useEffect, useState } from "react";
import type { InvitationGuest } from "@/lib/types";
import { useConfirm } from "@/components/ConfirmProvider";

const inputCls = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";
const labelCls = "mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500";

// Fase C — Pengelola daftar tamu & QR check-in di dashboard pemilik.
export default function GuestManager({
  invitationId,
  slug,
  initialGuests,
}: {
  invitationId: string;
  slug: string;
  initialGuests: InvitationGuest[];
}) {
  const confirm = useConfirm();
  const [guests, setGuests] = useState<InvitationGuest[]>(initialGuests);
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const arrived = guests.filter((g) => g.checkedInAt).length;

  async function refresh() {
    const res = await fetch(`/api/invitations/${invitationId}/guests`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.guests)) setGuests(data.guests);
    }
  }

  async function addSingle(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await confirm({
      title: "Tambah tamu ini?",
      message: `“${name.trim()}” akan ditambahkan ke daftar tamu dan otomatis mendapat kode & QR check-in.`,
      confirmLabel: "Ya, Tambah",
    });
    if (!ok) return;
    setBusy(true);
    setError("");
    setMessage("");
    const res = await fetch(`/api/invitations/${invitationId}/guests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), group: group.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal menambah tamu.");
      return;
    }
    setName("");
    setMessage(`Tamu “${data.guests?.[0]?.name ?? ""}” ditambahkan dengan kode ${data.guests?.[0]?.code ?? ""}.`);
    await refresh();
  }

  async function addBulk(e: React.FormEvent) {
    e.preventDefault();
    if (!bulk.trim()) return;
    const count = bulk.split("\n").map((s) => s.trim()).filter(Boolean).length;
    const ok = await confirm({
      title: `Tambah ${count} tamu sekaligus?`,
      message: "Setiap nama akan ditambahkan ke daftar tamu dan otomatis mendapat kode & QR check-in.",
      confirmLabel: "Ya, Tambah Semua",
    });
    if (!ok) return;
    setBusy(true);
    setError("");
    setMessage("");
    const res = await fetch(`/api/invitations/${invitationId}/guests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ names: bulk }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal menambah tamu massal.");
      return;
    }
    setBulk("");
    setMessage(`${data.guests?.length ?? 0} tamu ditambahkan.`);
    await refresh();
  }

  async function manualCheckin(g: InvitationGuest) {
    const ok = await confirm({
      title: `Check-in manual untuk “${g.name}”?`,
      message: "Kehadiran tamu ini akan dicatat sekarang, seolah ia memindai QR di meja penerima tamu.",
      confirmLabel: "Ya, Check-in",
    });
    if (!ok) return;
    setError("");
    const res = await fetch(`/api/invitations/${invitationId}/guests/${g.id}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Gagal check-in manual.");
      return;
    }
    setMessage(
      data.alreadyCheckedIn
        ? `“${g.name}” sudah tercatat hadir sebelumnya.`
        : `“${g.name}” berhasil di-check-in manual.`
    );
    await refresh();
  }

  async function removeGuest(g: InvitationGuest) {
    const ok = await confirm({
      title: `Hapus tamu “${g.name}”?`,
      message: "Tamu ini akan dihapus dari daftar beserta kode check-in-nya. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Ya, Hapus",
      danger: true,
    });
    if (!ok) return;
    setError("");
    const res = await fetch(`/api/invitations/${invitationId}/guests/${g.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Gagal menghapus tamu.");
      return;
    }
    setMessage(`Tamu “${g.name}” dihapus.`);
    await refresh();
  }

  async function copyLink(g: InvitationGuest) {
    const url = `${origin}/invitation/${slug}?to=${encodeURIComponent(g.name)}&kode=${g.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(g.id);
      setTimeout(() => setCopiedId((cur) => (cur === g.id ? null : cur)), 2000);
    } catch {
      setError("Gagal menyalin tautan. Salin manual: " + url);
    }
  }

  return (
    <div>
      {message && <p className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={addSingle} className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="font-display text-lg">Tambah Tamu</h3>
          <div className="mt-3 grid gap-3">
            <div>
              <label className={labelCls}>Nama Tamu</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mis. Budi Santoso" required />
            </div>
            <div>
              <label className={labelCls}>Grup / Keterangan</label>
              <input className={inputCls} value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Mis. Keluarga Mempelai Wanita, Teman Kantor" />
            </div>
            <button type="submit" disabled={busy} className="rounded-full bg-ink py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50">
              {busy ? "Menyimpan…" : "+ Tambah Tamu"}
            </button>
          </div>
        </form>

        <form onSubmit={addBulk} className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="font-display text-lg">Tambah Massal</h3>
          <div className="mt-3 grid gap-3">
            <div>
              <label className={labelCls}>Satu nama per baris</label>
              <textarea
                className={inputCls}
                rows={4}
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
                placeholder={"Budi Santoso\nSari Wulandari\nKeluarga Besar Hartono"}
              />
            </div>
            <button type="submit" disabled={busy} className="rounded-full border border-ink py-2.5 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold disabled:opacity-50">
              {busy ? "Menyimpan…" : "Tambahkan Semua"}
            </button>
          </div>
        </form>
      </div>

      <p className="mt-8 text-sm text-stone-500">
        Total tamu: <strong className="text-ink">{guests.length}</strong> · Sudah check-in:{" "}
        <strong className="text-green-700">{arrived}</strong>
      </p>

      <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-stone-100 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Tamu</th>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Tautan Personal</th>
              <th className="px-4 py-3">QR Check-in</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{g.name}</p>
                  {g.group && <p className="text-xs text-stone-500">{g.group}</p>}
                </td>
                <td className="px-4 py-3 font-mono text-xs tracking-widest">{g.code}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => copyLink(g)}
                    className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold"
                  >
                    {copiedId === g.id ? "Tersalin ✓" : "Salin Tautan"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/invitations/${invitationId}/guests/${g.id}/qr`}
                      alt={`QR check-in ${g.name}`}
                      className="h-14 w-14 rounded border border-stone-200"
                      loading="lazy"
                    />
                    <a
                      href={`/api/invitations/${invitationId}/guests/${g.id}/qr`}
                      download={`qr-${slug}-${g.code}.png`}
                      className="text-xs font-medium text-gold underline"
                    >
                      Unduh
                    </a>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {g.checkedInAt ? (
                    <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                      Hadir · {new Date(g.checkedInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  ) : (
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-500">Belum</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {!g.checkedInAt && (
                      <button
                        type="button"
                        onClick={() => manualCheckin(g)}
                        className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        Check-in Manual
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeGuest(g)}
                      className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {guests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                  Belum ada tamu terdaftar. Tambahkan lewat formulir di atas — setiap tamu
                  otomatis mendapat kode & QR check-in.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
