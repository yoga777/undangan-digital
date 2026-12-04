import Link from "next/link";
import { redirect } from "next/navigation";
import PublishToggle from "@/components/PublishToggle";
import SharePanel from "@/components/SharePanel";
import { getCurrentUser } from "@/lib/auth";
import { claimCarriedGuestDraft, GUEST_OWNER_ID, readCarriedDraft } from "@/lib/draftCarry";
import { guestKey } from "@/lib/guest";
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

      <div id="undangan-saya" className="mt-10 flex scroll-mt-24 items-center justify-between">
        <h2 className="font-display text-2xl">Undangan Saya</h2>
        <Link href="/#katalog" className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          + Buat Undangan Baru
        </Link>
      </div>

      {myInvitations.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
          Belum ada undangan. Pilih template dari katalog untuk memulai.
        </p>
      )}

      <div className="mt-4 space-y-4">
        {myInvitations.map((inv) => {
          const status = effectiveStatus(inv);
          const tpl = db.templates.find((t) => t.id === inv.templateId);
          const rsvpCount = db.rsvps.filter((r) => r.invitationId === inv.id).length;
          const views = (db.guestViews ?? []).filter((v) => v.invitationId === inv.id);
          const namedViews = views.filter((v) => v.guestName);
          return (
            <article key={inv.id} className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl">{inv.name}</h3>
                  <p className="mt-0.5 text-sm text-stone-500">
                    Template {tpl?.name ?? "-"} · /invitation/{inv.slug} ·{" "}
                    {inv.published ? "Terpublikasi" : "Belum dipublikasikan"} · RSVP: {rsvpCount}
                  </p>
                  <p className="mt-1 text-sm">
                    Status:{" "}
                    {status === "draft" ? (
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                        Draft Gratis — belum aktif
                      </span>
                    ) : (
                      <span className={`font-semibold ${status === "active" ? "text-green-700" : status === "expired" ? "text-red-600" : "text-stone-600"}`}>
                        {statusLabel[status]}
                      </span>
                    )}{" "}
                    {status !== "draft" && <>· Aktif s.d. {formatDateID(inv.expiredAt)}</>}
                    {inv.pin && <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500">PIN aktif</span>}
                  </p>
                </div>
                <PublishToggle invitationId={inv.id} published={inv.published} canPublish={status === "active"} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {status === "active" || status === "draft" ? (
                  <Link href={`/dashboard/invitations/${inv.id}/edit`} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
                    Kelola / Edit
                  </Link>
                ) : (
                  <span className="rounded-full bg-stone-100 px-4 py-2 text-sm text-stone-400" title="Editor terkunci untuk undangan tidak aktif">
                    Edit Terkunci
                  </span>
                )}
                {status === "draft" && (
                  <Link href={`/checkout?activate=${inv.id}`} className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
                    Aktifkan
                  </Link>
                )}
                <Link href={`/dashboard/invitations/${inv.id}/preview`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold">
                  Preview
                </Link>
                <Link href={`/dashboard/invitations/${inv.id}/tamu`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold">
                  Tamu & Check-in
                </Link>
                {inv.published && status === "active" && (
                  <Link href={`/invitation/${inv.slug}`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold">
                    Buka Halaman Publik
                  </Link>
                )}
                {inv.published && status === "active" && (
                  <a href={`/invitation/${inv.slug}/layar`} target="_blank" rel="noreferrer" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold">
                    Buka Layar Ucapan
                  </a>
                )}
                {(status === "expired" || status === "active") && (
                  <Link href={`/checkout?extend=${inv.id}`} className="rounded-full border border-gold px-4 py-2 text-sm font-medium text-gold hover:bg-amber-50">
                    Perpanjang Masa Aktif
                  </Link>
                )}
              </div>
              {status === "expired" && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  Masa aktif berakhir — editor dan halaman publik terkunci. Lakukan perpanjangan untuk mengaktifkan kembali (konten Anda tetap tersimpan).
                </p>
              )}
              {status === "draft" && (
                <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
                  Draft gratis: halaman publik belum bisa dibuka tamu. Aktifkan dengan paket berbayar untuk mulai membagikan.
                </p>
              )}
              {inv.published && status === "active" && (
                <div className="mt-4 space-y-4">
                  <SharePanel slug={inv.slug} guestKeyValue={guestKey(inv.id)} />
                  <div className="rounded-xl border border-stone-200 bg-white p-4">
                    <p className="text-sm font-semibold">
                      Sudah Dibuka — {views.length} kali
                    </p>
                    {namedViews.length === 0 ? (
                      <p className="mt-1 text-xs text-stone-500">
                        Belum ada tamu bernama yang tercatat membuka. Bagikan tautan
                        per-tamu dari panel di atas agar nama tamu tercatat di sini.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1 text-sm text-stone-600">
                        {namedViews.slice(0, 50).map((v) => (
                          <li key={v.id} className="flex flex-wrap justify-between gap-2 border-b border-stone-50 py-1">
                            <span>{v.guestName}</span>
                            <span className="text-xs text-stone-400">
                              {new Date(v.createdAt).toLocaleString("id-ID")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <h2 id="transaksi" className="mt-12 scroll-mt-24 font-display text-2xl">Riwayat Transaksi</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-stone-100 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {myOrders.map((o) => (
              <tr key={o.id} className="border-b border-stone-50">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{formatDateID(o.createdAt)}</td>
                <td className="px-4 py-3">{formatRupiah(o.total)}</td>
                <td className="px-4 py-3">{orderStatusLabel(o.status)}</td>
                <td className="px-4 py-3">
                  {o.status === "pending" && (
                    <Link href={`/payment/${o.id}`} className="font-medium text-gold underline">Bayar</Link>
                  )}
                  {o.status === "awaiting_confirmation" && (
                    <span className="text-blue-700">Pembayaran menunggu konfirmasi admin</span>
                  )}
                </td>
              </tr>
            ))}
            {myOrders.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-stone-400">Belum ada transaksi.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
