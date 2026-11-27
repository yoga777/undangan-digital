"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { btnDanger, btnGhost } from "./ConfirmModal";
import { adminApi, errMsg } from "./api";
import { formatDateID } from "@/lib/format";

export interface AdminInvitationRow {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  templateName: string;
  status: string; // status efektif (termasuk turunan expired)
  rawStatus: string;
  published: boolean;
  expiredAt: string | null;
  createdAt: string;
}

type Action = "suspend" | "activate" | "extend30" | "publish" | "unpublish" | "delete";

const ACTION_TEXT: Record<Action, { title: string; label: string; msg: (r: AdminInvitationRow) => string }> = {
  suspend: { title: "Nonaktifkan Undangan", label: "Ya, Nonaktifkan", msg: (r) => `Nonaktifkan undangan /${r.slug}? Halaman publiknya tidak bisa diakses selama dinonaktifkan.` },
  activate: { title: "Aktifkan Undangan", label: "Ya, Aktifkan", msg: (r) => `Aktifkan kembali undangan /${r.slug}? Bila masa aktifnya sudah lewat, otomatis diperpanjang 30 hari dari sekarang.` },
  extend30: { title: "Perpanjang 30 Hari", label: "Ya, Perpanjang", msg: (r) => `Tambah masa aktif undangan /${r.slug} sebanyak 30 hari?` },
  publish: { title: "Publikasikan Undangan", label: "Ya, Publikasikan", msg: (r) => `Publikasikan undangan /${r.slug}? Tamu bisa membukanya selama masa aktif berlaku.` },
  unpublish: { title: "Tarik Publikasi", label: "Ya, Tarik", msg: (r) => `Tarik publikasi undangan /${r.slug}? Halaman publiknya tidak bisa diakses tamu.` },
  delete: { title: "Hapus Undangan", label: "Ya, Hapus Permanen", msg: (r) => `Hapus PERMANEN undangan /${r.slug} beserta RSVP dan buku tamunya? Aksi ini tidak bisa dibatalkan.` },
};

export default function InvitationsManager({ invitations }: { invitations: AdminInvitationRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [confirm, setConfirm] = useState<{ action: Action; row: AdminInvitationRow } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = invitations.filter((i) => {
    const matchText =
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.slug.toLowerCase().includes(search.toLowerCase()) ||
      i.ownerEmail.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "semua" || i.status === statusFilter;
    return matchText && matchStatus;
  });

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    const res = await adminApi(`/api/admin/invitations/${confirm.row.id}`, "POST", { action: confirm.action });
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(`Aksi berhasil untuk undangan /${confirm.row.slug}.`);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, slug, atau email pemilik…"
          className="w-full max-w-sm rounded-xl border border-stone-300 px-3 py-2 text-sm"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-stone-300 px-3 py-2 text-sm">
          <option value="semua">Semua status</option>
          <option value="active">Aktif</option>
          <option value="expired">Expired</option>
          <option value="suspended">Suspended</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="archived">Archived</option>
        </select>
        <span className="text-sm text-stone-500">{filtered.length} undangan</span>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Undangan</th><th className="px-4 py-3">Pemilik</th>
              <th className="px-4 py-3">Template</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Publikasi</th><th className="px-4 py-3">Berakhir</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <span className="font-medium">{r.name}</span>
                  <br />
                  <Link href={`/invitation/${r.slug}`} className="text-xs text-gold hover:underline">/{r.slug}</Link>
                </td>
                <td className="px-4 py-3">{r.ownerEmail}</td>
                <td className="px-4 py-3">{r.templateName}</td>
                <td className="px-4 py-3 capitalize">{r.status.replace("_", " ")}</td>
                <td className="px-4 py-3">{r.published ? "Published" : "Draft"}</td>
                <td className="px-4 py-3">{formatDateID(r.expiredAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {r.rawStatus === "suspended" || r.status === "expired" ? (
                      <button className={btnGhost} onClick={() => setConfirm({ action: "activate", row: r })}>Aktifkan</button>
                    ) : (
                      <button className={btnGhost} onClick={() => setConfirm({ action: "suspend", row: r })}>Nonaktifkan</button>
                    )}
                    <button className={btnGhost} onClick={() => setConfirm({ action: "extend30", row: r })}>+30 Hari</button>
                    {r.published ? (
                      <button className={btnGhost} onClick={() => setConfirm({ action: "unpublish", row: r })}>Tarik Publikasi</button>
                    ) : (
                      <button className={btnGhost} onClick={() => setConfirm({ action: "publish", row: r })}>Publikasikan</button>
                    )}
                    <button className={btnDanger} onClick={() => setConfirm({ action: "delete", row: r })}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-stone-400">Tidak ada undangan yang cocok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={!!confirm}
        title={confirm ? ACTION_TEXT[confirm.action].title : ""}
        message={confirm ? ACTION_TEXT[confirm.action].msg(confirm.row) : ""}
        confirmLabel={confirm ? ACTION_TEXT[confirm.action].label : "Ya"}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}
