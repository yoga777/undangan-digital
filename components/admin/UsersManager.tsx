"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { FormModal, btnDanger, btnGhost, btnPrimary, inputCls, labelCls } from "./ConfirmModal";
import { useConfirm } from "@/components/ConfirmProvider";
import { adminApi, errMsg } from "./api";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt: string;
  invitationCount: number;
}

type ConfirmKind = "suspend" | "activate" | "delete";

export default function UsersManager({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const askConfirm = useConfirm();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", role: "user", status: "active" });
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; user: AdminUserRow } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  function openEdit(u: AdminUserRow) {
    setEditing(u);
    setForm({ name: u.name, phone: u.phone, role: u.role, status: u.status === "suspended" ? "suspended" : "active" });
    setError("");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const confirmed = await askConfirm({
      title: "Simpan perubahan pengguna?",
      message: `Perubahan pada akun ${editing.email} akan disimpan.`,
      confirmLabel: "Ya, Simpan",
    });
    if (!confirmed) return;
    setBusy(true);
    setError("");
    const { ok, data } = await adminApi(`/api/admin/users/${editing.id}`, "PATCH", form);
    setBusy(false);
    if (!ok) return setError(errMsg(data));
    setEditing(null);
    setNotice(`Pengguna ${editing.email} berhasil diubah.`);
    router.refresh();
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    const { kind, user } = confirm;
    const res =
      kind === "delete"
        ? await adminApi(`/api/admin/users/${user.id}`, "DELETE")
        : await adminApi(`/api/admin/users/${user.id}`, "PATCH", {
            status: kind === "suspend" ? "suspended" : "active",
          });
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(
      kind === "delete"
        ? `Pengguna ${user.email} dihapus.`
        : `Pengguna ${user.email} ${kind === "suspend" ? "dinonaktifkan" : "diaktifkan"}.`
    );
    router.refresh();
  }

  const confirmText: Record<ConfirmKind, { title: string; msg: (u: AdminUserRow) => string; label: string }> = {
    suspend: {
      title: "Nonaktifkan Pengguna",
      msg: (u) => `Nonaktifkan ${u.email}? Pengguna ini tidak akan bisa login selama dinonaktifkan.`,
      label: "Ya, Nonaktifkan",
    },
    activate: {
      title: "Aktifkan Pengguna",
      msg: (u) => `Aktifkan kembali ${u.email}? Pengguna ini bisa login lagi.`,
      label: "Ya, Aktifkan",
    },
    delete: {
      title: "Hapus Pengguna",
      msg: (u) => `Hapus ${u.email}? Data pengguna disembunyikan (soft-delete) dan tidak bisa login lagi. Aksi ini dicatat di log aktivitas.`,
      label: "Ya, Hapus",
    },
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau email…"
          className={`${inputCls} max-w-sm`}
        />
        <span className="text-sm text-stone-500">{filtered.length} pengguna</span>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Pengguna</th><th className="px-4 py-3">Telepon</th>
              <th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Undangan</th><th className="px-4 py-3">Terdaftar</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <span className="font-medium">{u.name}</span>
                  {u.id === currentUserId && <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500">Anda</span>}
                  <br /><span className="text-xs text-stone-400">{u.email}</span>
                </td>
                <td className="px-4 py-3">{u.phone || "-"}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${u.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                    {u.status === "active" ? "Aktif" : u.status === "suspended" ? "Nonaktif" : u.status}
                  </span>
                </td>
                <td className="px-4 py-3">{u.invitationCount}</td>
                <td className="px-4 py-3">{new Date(u.createdAt).toLocaleDateString("id-ID")}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button className={btnGhost} onClick={() => openEdit(u)}>Edit</button>
                    {u.status === "active" ? (
                      <button className={btnGhost} onClick={() => setConfirm({ kind: "suspend", user: u })}>Nonaktifkan</button>
                    ) : (
                      <button className={btnGhost} onClick={() => setConfirm({ kind: "activate", user: u })}>Aktifkan</button>
                    )}
                    <button className={btnDanger} onClick={() => setConfirm({ kind: "delete", user: u })}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-stone-400">Tidak ada pengguna yang cocok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <FormModal open={!!editing} title="Edit Pengguna" onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-4">
          <div>
            <label className={labelCls}>Email</label>
            <input value={editing?.email ?? ""} disabled className={`${inputCls} bg-stone-50 text-stone-400`} />
          </div>
          <div>
            <label className={labelCls}>Nama</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>Telepon / WhatsApp</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="active">Aktif</option>
                <option value="suspended">Nonaktif (suspended)</option>
              </select>
            </div>
          </div>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} onClick={() => setEditing(null)}>Batal</button>
            <button type="submit" className={btnPrimary} disabled={busy}>{busy ? "Menyimpan…" : "Simpan Perubahan"}</button>
          </div>
        </form>
      </FormModal>

      <ConfirmModal
        open={!!confirm}
        title={confirm ? confirmText[confirm.kind].title : ""}
        message={confirm ? confirmText[confirm.kind].msg(confirm.user) : ""}
        confirmLabel={confirm ? confirmText[confirm.kind].label : "Ya"}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}
