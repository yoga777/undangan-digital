import Link from "next/link";
import { formatDateID, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

// Log aktivitas — read-only, dengan pagination sederhana via ?page=.
export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const db = await readDB();
  const total = db.activityLogs.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(pageParam ?? 1) || 1), totalPages);
  const rows = db.activityLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const th = "px-4 py-3 text-left";
  const td = "px-4 py-3";

  return (
    <div>
      <h1 className="font-display text-3xl">Log Aktivitas</h1>
      <p className="mt-1 text-stone-500">Riwayat aktivitas platform, termasuk semua tindakan admin. Halaman {page} dari {totalPages} · total {total} catatan.</p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr><th className={th}>Waktu</th><th className={th}>Aktor</th><th className={th}>Modul</th><th className={th}>Aksi</th><th className={th}>Deskripsi</th></tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-stone-50 align-top">
                <td className={`${td} whitespace-nowrap text-xs text-stone-500`}>
                  {formatDateID(l.createdAt)}
                  <br />{new Date(l.createdAt).toLocaleTimeString("id-ID")}
                </td>
                <td className={td}>{l.userId ? db.users.find((u) => u.id === l.userId)?.email ?? l.userId : "—"}</td>
                <td className={`${td} capitalize`}>{l.module}</td>
                <td className={td}><span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-xs">{l.action}</span></td>
                <td className={td}>{l.description}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5} className={`${td} text-center text-stone-400`}>Belum ada aktivitas tercatat.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link href={`/admin/logs?page=${page - 1}`} className="rounded-full border border-stone-300 px-4 py-2 font-medium text-stone-600 hover:bg-white hover:border-gold hover:text-gold active:border-gold active:text-gold">← Sebelumnya</Link>
        ) : <span />}
        {page < totalPages ? (
          <Link href={`/admin/logs?page=${page + 1}`} className="rounded-full border border-stone-300 px-4 py-2 font-medium text-stone-600 hover:bg-white hover:border-gold hover:text-gold active:border-gold active:text-gold">Berikutnya →</Link>
        ) : <span />}
      </div>
    </div>
  );
}
