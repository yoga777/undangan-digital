import Link from "next/link";
import { notFound } from "next/navigation";
import DraftButton from "@/components/DraftButton";
import PublicInvitation from "@/components/PublicInvitation";
import { readDB } from "@/lib/store";
import type { Invitation } from "@/lib/types";

export const dynamic = "force-dynamic";

const dummyInvitation = (templateId: string, primary: string, font: Invitation["design"]["displayFont"]): Invitation => ({
  id: "preview",
  userId: "preview",
  templateId,
  orderItemId: null,
  name: "Preview Template",
  slug: "preview",
  status: "active",
  published: true,
  pin: null,
  thankYouEnabled: false,
  thankYouMessage: "",
  thankYouPhoto: "",
  startedAt: new Date().toISOString(),
  expiredAt: new Date(Date.now() + 86400000).toISOString(),
  design: { primaryColor: primary, displayFont: font, language: "id" },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  content: {
    groomName: "Romeo Pratama, S.T.",
    groomNickname: "Romeo",
    groomFather: "Bapak Hartono",
    groomMother: "Ibu Hartini",
    groomPhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80",
    brideName: "Juliet Maharani, S.E.",
    brideNickname: "Juliet",
    brideFather: "Bapak Wijaya",
    brideMother: "Ibu Wijayanti",
    bridePhoto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80",
    openingText:
      "Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.",
    akadDate: "2027-03-20",
    akadTime: "08.00 – 10.00 WIB",
    akadVenue: "Gedung Serbaguna Contoh",
    akadAddress: "Jl. Contoh No. 1, Jakarta",
    akadMapsUrl: "https://maps.google.com",
    receptionDate: "2027-03-21",
    receptionTime: "11.00 – 13.00 WIB",
    receptionVenue: "Ballroom Contoh",
    receptionAddress: "Jl. Contoh No. 2, Jakarta",
    receptionMapsUrl: "https://maps.google.com",
    loveStory: [
      { title: "Pertama Bertemu", date: "2020", text: "Sebuah pertemuan tak terduga yang menjadi awal segalanya." },
      { title: "Lamaran", date: "2026", text: "Dengan restu kedua keluarga, kami melangkah ke jenjang pernikahan." },
    ],
    gallery: [
      "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80",
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80",
    ],
    musicUrl: "",
    youtubeUrl: "",
    musicRequest: "",
    bankAccounts: [{ bank: "BCA", number: "1234567890", holder: "Romeo Pratama" }],
  },
});

export default async function TemplatePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pria?: string; wanita?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const db = await readDB();
  const template = db.templates.find((t) => t.slug === slug && t.status === "published");
  if (!template) notFound();
  const category = db.categories.find((c) => c.id === template.categoryId);

  // Fase A — preview terpersonalisasi: nama pengunjung menggantikan nama
  // mempelai contoh pada render preview di bawah.
  const pria = (sp.pria ?? "").trim().slice(0, 60);
  const wanita = (sp.wanita ?? "").trim().slice(0, 60);
  const previewInv = dummyInvitation(template.id, template.config.primaryColor, template.config.displayFont);
  if (pria) {
    previewInv.content.groomName = pria;
    previewInv.content.groomNickname = pria.split(" ")[0];
  }
  if (wanita) {
    previewInv.content.brideName = wanita;
    previewInv.content.brideNickname = wanita.split(" ")[0];
  }

  return (
    <div>
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Kategori {category?.name ?? "-"} · Tema {template.config.accentLabel}
          </p>
          <h1 className="mt-2 font-display text-3xl">{template.name}</h1>
          <p className="mt-2 max-w-2xl text-stone-600">{template.description}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {template.features.map((f) => (
              <li key={f} className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600">{f}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-start gap-3">
            <DraftButton templateId={template.id} label="Coba Gratis dengan Tema Ini" className="px-6 py-3" groomName={pria} brideName={wanita} />
            <Link
              href={`/checkout?template=${template.id}`}
              className="inline-block rounded-full border border-gold px-6 py-3 text-sm font-semibold text-gold hover:bg-amber-50"
            >
              Langsung Beli Paket
            </Link>
          </div>
          <p className="mt-3 text-xs text-stone-400">
            Coba gratis: buat draft undangan dari tema ini, isi data & lihat hasilnya
            dulu — bayar hanya saat mengaktifkan. Nama yang kamu pasang di bawah
            langsung terpakai di draft tersebut. Di bawah ini adalah preview langsung
            template{pria || wanita ? " dengan nama kalian" : " dengan data contoh"}.
          </p>
          <form method="get" className="mt-5 flex flex-col gap-2 rounded-2xl border border-stone-200 bg-cream p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">Nama Mempelai Pria</label>
              <input name="pria" defaultValue={pria} placeholder="cth: Andi Pratama" className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm" />
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">Nama Mempelai Wanita</label>
              <input name="wanita" defaultValue={wanita} placeholder="cth: Sinta Maharani" className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm" />
            </div>
            <button type="submit" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700">
              Pasang Nama Kalian
            </button>
          </form>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-0 py-6 sm:px-4">
        <div className="overflow-hidden border border-stone-200 sm:rounded-3xl">
          <PublicInvitation
            invitation={previewInv}
            template={template}
            interactive={false}
          />
        </div>
      </div>
    </div>
  );
}
