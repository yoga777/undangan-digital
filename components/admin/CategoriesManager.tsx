"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { FormModal, btnDanger, btnGhost, btnPrimary, inputCls, labelCls } from "./ConfirmModal";
import { useConfirm } from "@/components/ConfirmProvider";
import { adminApi, errMsg } from "./api";

export interface AdminCategoryRow {
  id: string;
  name: string;
  description: string;
  status: string;
  templateCount: number;
}

const emptyForm = { name: "", description: "", status: "active" };

export default function CategoriesManager({ categories }: { categories: AdminCategoryRow[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; cat: AdminCategoryRow } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState<AdminCategoryRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function openEdit(c: AdminCategoryRow) {
    setForm({ name: c.name, description: c.description, status: c.status });
    setModal({ mode: "edit", cat: c });
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await confirm({
      title: modal?.mode === "edit" ? "Simpan perubahan kategori?" : "Buat kategori baru?",
      message:
        modal?.mode === "edit"
          ? `Perubahan pada kategori “${form.name}” akan disimpan.`
          : `Kategori “${form.name}” akan dibuat dan bisa dipakai mengelompokkan template.`,
      confirmLabel: modal?.mode === "edit" ? "Ya, Simpan" : "Ya, Buat",
    });
    if (!ok) return;
    setBusy(true);
    setError("");
    const res =
      modal?.mode === "edit"
        ? await adminApi(`/api/admin/categories/${modal.cat.id}`, "PATCH", form)
        : await adminApi("/api/admin/categories", "POST", form);
    setBusy(false);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(modal?.mode === "edit" ? `Kategori ${form.name} diperbarui.` : `Kategori ${form.name} dibuat.`);
    setModal(null);
    router.refresh();
  }

  async function runDelete() {
    if (!confirmDelete) return;
    setBusy(true);
    setError("");
    const res = await adminApi(`/api/admin/categories/${confirmDelete.id}`, "DELETE");
    setBusy(false);
    setConfirmDelete(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(`Kategori ${confirmDelete.name} dihapus.`);
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500">{categories.length} kategori template.</p>
        <button className={btnPrimary} onClick={() => { setForm(emptyForm); setModal({ mode: "create" }); setError(""); }}>+ Tambah Kategori</button>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Template</th><th className="px-4 py-3">Aksi</th></tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <span className="font-medium">{c.name}</span>
                  {c.description && <><br /><span className="text-xs text-stone-400">{c.description}</span></>}
                </td>
                <td className="px-4 py-3 capitalize">{c.status === "active" ? "Aktif" : "Nonaktif"}</td>
                <td className="px-4 py-3">{c.templateCount} template</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button className={btnGhost} onClick={() => openEdit(c)}>Edit</button>
                    <button className={btnDanger} onClick={() => setConfirmDelete(c)}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-stone-400">Belum ada kategori.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <FormModal open={!!modal} title={modal?.mode === "edit" ? "Edit Kategori" : "Tambah Kategori"} onClose={() => setModal(null)}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className={labelCls}>Nama Kategori</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>Deskripsi</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} onClick={() => setModal(null)}>Batal</button>
            <button type="submit" className={btnPrimary} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
          </div>
        </form>
      </FormModal>

      <ConfirmModal
        open={!!confirmDelete}
        title="Hapus Kategori"
        message={`Hapus kategori ${confirmDelete?.name}? Kategori yang masih dipakai template tidak bisa dihapus (server akan menolak).`}
        confirmLabel="Ya, Hapus"
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={runDelete}
      />
    </div>
  );
}
