"use client";

// Modal konfirmasi kustom (BUKAN window.confirm/alert — sesuai aturan
// platform ini: setiap aksi yang mengubah data wajib konfirmasi via modal).
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  danger = true,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  // danger=true (bawaan, perilaku lama): tombol konfirmasi merah untuk aksi
  // destruktif. danger=false: tombol aksen platform untuk aksi biasa
  // (simpan, buat, keluar, kirim).
  danger?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="font-display text-xl text-ink">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-full px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
              danger ? "bg-red-600 hover:bg-red-700" : "bg-gold hover:opacity-90"
            }`}
          >
            {busy ? "Memproses…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Kerangka modal umum untuk form tambah/edit data.
export function FormModal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <h3 className="font-display text-xl text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-full px-2 text-xl leading-none text-stone-400 hover:text-stone-700"
          >
            ×
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export const inputCls =
  "w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-ink";
export const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500";
export const btnPrimary =
  "rounded-full bg-gold px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
export const btnGhost =
  "rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold disabled:opacity-50";
export const btnDanger =
  "rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50";
