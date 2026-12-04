import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { claimCarriedGuestDraft, GUEST_OWNER_ID, readCarriedDraft } from "@/lib/draftCarry";
import { orderStatusLabel } from "@/lib/format";
import { effectiveStatus, formatDateID, formatRupiah, logActivity, readDB, writeDB } from "@/lib/store";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  draft: "Draft Gratis — Belum Aktif",
  pending_payment: "Menunggu Pembayaran",
  active: "Aktif",
  expired: "Kedaluwarsa",
  suspended: "Ditangguhkan",
  archived: "Diarsipkan",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await readDB();
  // Klaim draft mode tamu: bila browser membawa cookie draft_carry milik
  // tamu (draft dibuat sebelum masuk), jadikan milik pengguna ini agar
  // langsung muncul di "Undangan Saya". Idempoten.
  const carried = await readCarriedDraft();
  if (carried && carried.userId === GUEST_OWNER_ID) {
    const result = claimCarriedGuestDraft(db, carried, user.id);
    if (result?.changed) {
      logActivity(db, user.id, "claim_draft", "invitations", result.inv.id,
        "Draft mode tamu diklaim ke akun (dari dashboard)");
      await writeDB(db);
    }
  }
  const myInvitations = db.invitations.filter((i) => i.userId === user.id);
  const myOrders = db.orders.filter((o) => o.userId === user.id);
  const active = myInvitations.filter((i) => effectiveStatus(i) === "active").length;
  const expired = myInvitations.filter((i) => effectiveStatus(i) === "expired").length;
  // Pratinjau ringkas: daftar lengkapnya kini di halaman masing-masing
  // (/dashboard/invitations dan /dashboard/transaksi).
  const recentInvitations = [...myInvitations]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const recentOrders = [...myOrders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  return (
    <div>
      <h1 className="font-display text-3xl">Halo, {user.name}</h1>
      <p className="mt-1 text-stone-500">Kelola undangan dan transaksi Anda.</p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        {[
          ["Total Undangan", myInvitations.length],
          ["Aktif", active],
          ["Kedaluwarsa", expired],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-2xl border border-stone-200 bg-white p-5 text-center">
            <p className="font-display text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-2xl">Undangan Terbaru</h2>
        <Link href="/dashboard/invitations" className="text-sm font-medium text-gold underline">
          Lihat Semua →
        </Link>
      </div>

      {recentInvitations.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Belum ada undangan.{" "}
          <Link href="/#katalog" className="font-medium text-gold underline">
            Pilih template dari katalog
          </Link>{" "}
          untuk memulai.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {recentInvitations.map((inv) => {
            const status = effectiveStatus(inv);
            const tpl = db.templates.find((t) => t.id === inv.templateId);
            return (
              <article
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-4"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-display text-lg">{inv.name}</h3>
                  <p className="mt-0.5 text-sm text-stone-500">
                    Template {tpl?.name ?? "-"} ·{" "}
                    {status === "draft" ? (
                      <span className="font-semibold text-blue-800">Draft Gratis — belum aktif</span>
                    ) : (
                      <span className={`font-semibold ${status === "active" ? "text-green-700" : status === "expired" ? "text-red-600" : "text-stone-600"}`}>
                        {statusLabel[status]}
                      </span>
                    )}
                    {status !== "draft" && <> · Aktif s.d. {formatDateID(inv.expiredAt)}</>}
                  </p>
                </div>
                {status === "active" || status === "draft" ? (
                  <Link
                    href={`/dashboard/invitations/${inv.id}/edit`}
                    className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
                  >
                    Kelola / Edit
                  </Link>
                ) : (
                  <Link
                    href="/dashboard/invitations"
                    className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold"
                  >
                    Detail
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-12 flex items-center justify-between">
        <h2 className="font-display text-2xl">Transaksi Terakhir</h2>
        <Link href="/dashboard/transaksi" className="text-sm font-medium text-gold underline">
          Lihat Semua →
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-stone-100 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.map((o) => (
              <tr key={o.id} className="border-b border-stone-50">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{formatDateID(o.createdAt)}</td>
                <td className="px-4 py-3">{formatRupiah(o.total)}</td>
                <td className="px-4 py-3">{orderStatusLabel(o.status)}</td>
              </tr>
            ))}
            {recentOrders.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-stone-400">Belum ada transaksi.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
