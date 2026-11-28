import { notFound } from "next/navigation";
import LayarUcapan from "@/components/LayarUcapan";
import { isPubliclyVisible, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

// Fase B — Layar Ucapan hari H: halaman fullscreen untuk TV/proyektor
// gedung yang menampilkan ucapan buku tamu bergantian. Hanya untuk
// undangan published + aktif (sama seperti halaman publik).
export default async function LayarUcapanPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDB();
  const inv = db.invitations.find((i) => i.slug === slug);
  if (!inv) notFound();
  if (!isPubliclyVisible(inv)) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B1220] px-6 text-center text-slate-200">
        <h1 className="font-display text-3xl">Layar Ucapan Tidak Tersedia</h1>
        <p className="mt-2 max-w-md text-slate-400">
          Undangan ini belum dipublikasikan atau sudah tidak aktif.
        </p>
      </div>
    );
  }
  const c = inv.content;
  const coupleTitle = `${c.groomNickname || c.groomName || "Mempelai Pria"} & ${c.brideNickname || c.brideName || "Mempelai Wanita"}`;
  const wishes = db.guestbooks
    .filter((g) => g.invitationId === inv.id && g.status === "visible")
    .slice(0, 100)
    .map((g) => ({ guestName: g.guestName, message: g.message, createdAt: g.createdAt }));

  return <LayarUcapan slug={slug} coupleTitle={coupleTitle} initialWishes={wishes} />;
}
