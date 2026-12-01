// Helper murni (aman dipakai di Client Component maupun Server Component).

// Label status order untuk semua tampilan (dashboard user, admin, halaman
// pembayaran). Status BARU wajib ditambah di sini agar tidak pernah tampil
// sebagai string mentah (mis. "awaiting_confirmation") di UI.
export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  awaiting_confirmation: "Menunggu Konfirmasi",
  paid: "Lunas",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  refunded: "Refund",
};

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

export function formatRupiah(n: number): string {
  return "Rp" + n.toLocaleString("id-ID");
}

export function formatDateID(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
