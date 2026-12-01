"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ConfirmModal, { FormModal, btnDanger, btnGhost, btnPrimary, inputCls, labelCls } from "./ConfirmModal";
import { useConfirm } from "@/components/ConfirmProvider";
import { adminApi, errMsg } from "./api";
import { formatRupiah } from "@/lib/format";

export interface AdminPackageRow {
  id: string;
  name: string;
  description: string;
  durationDays: number;
  price: number;
  features: string[];
  status: string;
  orderCount: number;
}

const emptyForm = { name: "", durationDays: "30", price: "49000", description: "", features: "", status: "active" };

export default function PackagesManager({ packages }: { packages: AdminPackageRow[] }) {
  const router = useRouter();
  const askConfirm = useConfirm();
  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; pkg: AdminPackageRow } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [confirm, setConfirm] = useState<{ kind: "delete" | "toggle"; pkg: AdminPackageRow } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function openCreate() {
    setForm(emptyForm);
    setModal({ mode: "create" });
    setError("");
  }
  function openEdit(p: AdminPackageRow) {
    setForm({
      name: p.name,
      durationDays: String(p.durationDays),
      price: String(p.price),
      description: p.description,
      features: p.features.join(", "),
      status: p.status,
    });
    setModal({ mode: "edit", pkg: p });
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await askConfirm({
      title: modal?.mode === "edit" ? "Simpan perubahan paket?" : "Buat paket baru?",
      message:
        modal?.mode === "edit"
          ? `Perubahan pada paket “${form.name}” akan disimpan dan berlaku untuk pesanan berikutnya.`
          : `Paket “${form.name}” akan dibuat dengan harga dan durasi sesuai formulir.`,
      confirmLabel: modal?.mode === "edit" ? "Ya, Simpan" : "Ya, Buat",
    });
    if (!ok) return;
    setBusy(true);
    setError("");
    const payload = {
      name: form.name,
      durationDays: Number(form.durationDays),
      price: Number(form.price),
      description: form.description,
      features: form.features,
      status: form.status,
    };
    const res =
      modal?.mode === "edit"
        ? await adminApi(`/api/admin/packages/${modal.pkg.id}`, "PATCH", payload)
        : await adminApi("/api/admin/packages", "POST", payload);
    setBusy(false);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(modal?.mode === "edit" ? `Paket ${form.name} diperbarui.` : `Paket ${form.name} dibuat.`);
    setModal(null);
    router.refresh();
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    const res =
      confirm.kind === "delete"
        ? await adminApi(`/api/admin/packages/${confirm.pkg.id}`, "DELETE")
        : await adminApi(`/api/admin/packages/${confirm.pkg.id}`, "PATCH", {
            status: confirm.pkg.status === "active" ? "inactive" : "active",
          });
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return setError(errMsg(res.data));
    setNotice(confirm.kind === "delete" ? `Paket ${confirm.pkg.name} dihapus.` : `Status paket ${confirm.pkg.name} diubah.`);
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500">{packages.length} paket. Perubahan harga/durasi langsung berlaku di katalog & checkout.</p>
        <button className={btnPrimary} onClick={openCreate}>+ Tambah Paket</button>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Paket</th><th className="px-4 py-3">Durasi</th>
              <th className="px-4 py-3">Harga</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dipakai Order</th><th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {packages.map((p) => (
              <tr key={p.id} className="border-b border-stone-50 align-top">
                <td className="px-4 py-3">
                  <span className="font-medium">{p.name}</span>
                  {p.description && <><br /><span className="text-xs text-stone-400">{p.description}</span></>}
                  {p.features.length > 0 && <><br /><span className="text-xs text-stone-400">{p.features.join(" · ")}</span></>}
                </td>
                <td className="px-4 py-3">{p.durationDays} hari</td>
                <td className="px-4 py-3">{formatRupiah(p.price)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>
                    {p.status === "active" ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="px-4 py-3">{p.orderCount}×</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button className={btnGhost} onClick={() => openEdit(p)}>Edit</button>
                    <button className={btnGhost} onClick={() => setConfirm({ kind: "toggle", pkg: p })}>
                      {p.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button className={btnDanger} onClick={() => setConfirm({ kind: "delete", pkg: p })}>Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {packages.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-stone-400">Belum ada paket.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <FormModal open={!!modal} title={modal?.mode === "edit" ? "Edit Paket" : "Tambah Paket"} onClose={() => setModal(null)}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className={labelCls}>Nama Paket</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Durasi (hari)</label>
              <input type="number" min={1} value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} className={inputCls} required />
            </div>
            <div>
              <label className={labelCls}>Harga (Rp)</label>
              <input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={inputCls} required />
            </div>
          </div>
          <div>
            <label className={labelCls}>Deskripsi</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Fitur (pisahkan koma)</label>
            <input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className={inputCls} placeholder="Galeri foto, RSVP, Musik latar" />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
              <option value="active">Aktif (bisa dibeli)</option>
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
        open={!!confirm}
        title={confirm?.kind === "delete" ? "Hapus Paket" : "Ubah Status Paket"}
        message={
          confirm?.kind === "delete"
            ? `Hapus paket ${confirm?.pkg.name}? Paket yang sudah dipakai transaksi tidak bisa dihapus (akan ditolak server).`
            : `Ubah status paket ${confirm?.pkg.name} menjadi ${confirm?.pkg.status === "active" ? "nonaktif (tidak bisa dibeli)" : "aktif"}?`
        }
        confirmLabel={confirm?.kind === "delete" ? "Ya, Hapus" : "Ya, Ubah"}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}
