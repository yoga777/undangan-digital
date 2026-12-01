"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { FormModal, btnDanger, btnGhost, btnPrimary, inputCls, labelCls } from "./ConfirmModal";
import { useConfirm } from "@/components/ConfirmProvider";
import { adminApi, errMsg } from "./api";

export interface AdminTemplateRow {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  description: string;
  thumbnail: string;
  features: string[];
  primaryColor: string;
  displayFont: string;
  bodyFont: string;
  layout: string;
  status: string;
  usageCount: number;
}

export interface CategoryOption {
  id: string;
  name: string;
}

const FONTS = ["Playfair Display", "Cormorant Garamond", "Great Vibes", "Montserrat", "Dancing Script"];
const BODY_FONTS = ["Poppins", "Inter", "Quicksand", "Montserrat"];
const LAYOUTS = [
  { value: "klasik", label: "Klasik (serif, rata tengah, ornamen)" },
  { value: "modern", label: "Modern (sans, rata kiri, hairline)" },
  { value: "botanikal", label: "Botanikal (script, ornamen daun)" },
];
const emptyForm = {
  name: "", categoryId: "", description: "", thumbnail: "", features: "",
  primaryColor: "#2563EB", displayFont: "Playfair Display", bodyFont: "Poppins",
  layout: "klasik", status: "draft",
};

export default function TemplatesManager({
  templates,
  categories,
}: {
  templates: AdminTemplateRow[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const askConfirm = useConfirm();
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; tpl: AdminTemplateRow } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [confirm, setConfirm] = useState<{ kind: "delete" | "publish" | "archive"; tpl: AdminTemplateRow } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = templates.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));

  function openCreate() {
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? "" });
    setModal({ mode: "create" });
    setError("");
  }
  function openEdit(t: AdminTemplateRow) {
    setForm({
      name: t.name, categoryId: t.categoryId, description: t.description,
      thumbnail: t.thumbnail, features: t.features.join(", "),
      primaryColor: t.primaryColor, displayFont: t.displayFont, bodyFont: t.bodyFont,
      layout: t.layout, status: t.status,
    });
    setModal({ mode: "edit", tpl: t });
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await askConfirm({
      title: modal?.mode === "edit" ? "Simpan perubahan template?" : "Buat template baru?",
      message:
        modal?.mode === "edit"
          ? `Perubahan pada template “${form.name}” akan disimpan.`
          : `Template “${form.name}” akan dibuat (status awal mengikuti pilihan status pada formulir).`,
      confirmLabel: modal?.mode === "edit" ? "Ya, Simpan" : "Ya, Buat",
    });
    if (!ok) return;
    setBusy(true);
    setError("");
    const res =
      modal?.mode === "edit"
        ? await adminApi(`/api/admin/templates/${modal.tpl.id}`, "PATCH", form)
        : await adminApi("/api/admin/templates", "POST", form);
    setBusy(false);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(modal?.mode === "edit" ? `Template ${form.name} diperbarui.` : `Template ${form.name} dibuat.`);
    setModal(null);
    router.refresh();
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    const res =
      confirm.kind === "delete"
        ? await adminApi(`/api/admin/templates/${confirm.tpl.id}`, "DELETE")
        : await adminApi(`/api/admin/templates/${confirm.tpl.id}`, "PATCH", {
            status: confirm.kind === "publish" ? "published" : "archived",
          });
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(
      confirm.kind === "delete"
        ? `Template ${confirm.tpl.name} dihapus.`
        : confirm.kind === "publish"
          ? `Template ${confirm.tpl.name} diterbitkan ke katalog.`
          : `Template ${confirm.tpl.name} diarsipkan.`
    );
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari template…" className={`${inputCls} max-w-sm`} />
        <span className="text-sm text-stone-500">{filtered.length} template</span>
        <button className={`${btnPrimary} ml-auto`} onClick={openCreate}>+ Tambah Template</button>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Template</th><th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Warna / Font</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dipakai</th><th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {t.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.thumbnail} alt={t.name} className="h-10 w-14 rounded-lg object-cover" />
                    ) : (
                      <span className="flex h-10 w-14 items-center justify-center rounded-lg bg-stone-100 text-xs text-stone-400">no img</span>
                    )}
                    <span>
                      <span className="font-medium">{t.name}</span>
                      <br /><span className="text-xs text-stone-400">/{t.slug}</span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">{t.categoryName}</td>
                <td className="px-4 py-3">
                  <span className="mr-2 inline-block h-3.5 w-3.5 rounded-full border border-stone-200 align-middle" style={{ backgroundColor: t.primaryColor }} />
                  <span className="text-xs">{t.primaryColor} · {t.displayFont} · {t.layout}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${t.status === "published" ? "bg-emerald-50 text-emerald-700" : t.status === "archived" ? "bg-stone-100 text-stone-500" : "bg-amber-50 text-amber-700"}`}>
                    {t.status === "published" ? "Terbit" : t.status === "archived" ? "Arsip" : "Draft"}
                  </span>
                </td>
                <td className="px-4 py-3">{t.usageCount} undangan</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button className={btnGhost} onClick={() => openEdit(t)}>Edit</button>
                    {t.status !== "published" ? (
                      <button className={btnGhost} onClick={() => setConfirm({ kind: "publish", tpl: t })}>Terbitkan</button>
                    ) : (
                      <button className={btnGhost} onClick={() => setConfirm({ kind: "archive", tpl: t })}>Arsipkan</button>
                    )}
                    <button className={btnDanger} onClick={() => setConfirm({ kind: "delete", tpl: t })}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-stone-400">Tidak ada template yang cocok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <FormModal open={!!modal} title={modal?.mode === "edit" ? "Edit Template" : "Tambah Template"} onClose={() => setModal(null)}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className={labelCls}>Nama Template</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>Kategori</label>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={inputCls} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Deskripsi</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} rows={3} />
          </div>
          <div>
            <label className={labelCls}>URL Thumbnail</label>
            <input value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} className={inputCls} placeholder="https://…" />
          </div>
          <div>
            <label className={labelCls}>Fitur (pisahkan koma)</label>
            <input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className={inputCls} placeholder="Galeri foto, RSVP & buku tamu, Musik latar" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Warna Utama</label>
              <input type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} className="h-10 w-full rounded-xl border border-stone-300 p-1" />
            </div>
            <div>
              <label className={labelCls}>Font</label>
              <select value={form.displayFont} onChange={(e) => setForm({ ...form, displayFont: e.target.value })} className={inputCls}>
                {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="draft">Draft</option>
                <option value="published">Terbit (muncul di katalog)</option>
                <option value="archived">Arsip</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Layout Undangan</label>
              <select value={form.layout} onChange={(e) => setForm({ ...form, layout: e.target.value })} className={inputCls}>
                {LAYOUTS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Font Isi (Body)</label>
              <select value={form.bodyFont} onChange={(e) => setForm({ ...form, bodyFont: e.target.value })} className={inputCls}>
                {BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} onClick={() => setModal(null)}>Batal</button>
            <button type="submit" className={btnPrimary} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
          </div>
        </form>
      </FormModal>

      <ConfirmModal
        open={!!confirm}
        title={confirm?.kind === "delete" ? "Hapus Template" : confirm?.kind === "publish" ? "Terbitkan Template" : "Arsipkan Template"}
        message={
          confirm?.kind === "delete"
            ? `Hapus template ${confirm?.tpl.name}? Template yang masih dipakai undangan tidak bisa dihapus (server akan menolak) — arsipkan saja sebagai gantinya.`
            : confirm?.kind === "publish"
              ? `Terbitkan template ${confirm?.tpl.name}? Template akan langsung muncul di katalog publik.`
              : `Arsipkan template ${confirm?.tpl.name}? Template tidak lagi muncul di katalog, tapi undangan lama yang memakainya tetap berjalan.`
        }
        confirmLabel={confirm?.kind === "delete" ? "Ya, Hapus" : confirm?.kind === "publish" ? "Ya, Terbitkan" : "Ya, Arsipkan"}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}
