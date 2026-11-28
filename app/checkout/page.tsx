import Link from "next/link";
import { redirect } from "next/navigation";
import CheckoutClient from "@/components/CheckoutClient";
import { getCurrentUser } from "@/lib/auth";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; extend?: string; activate?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const db = await readDB();
  const packages = db.packages.filter((p) => p.status === "active");

  // Fase A — aktivasi draft gratis: pilih paket untuk mengaktifkan draft.
  if (sp.activate) {
    const inv = db.invitations.find((i) => i.id === sp.activate && i.userId === user.id);
    if (!inv) redirect("/dashboard");
    if (inv.status !== "draft") redirect("/dashboard");
    const tpl = db.templates.find((t) => t.id === inv.templateId);
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="font-display text-3xl">Aktifkan Undangan</h1>
        <p className="mt-2 text-stone-600">
          Draft <strong>{inv.name}</strong> (template {tpl?.name ?? "-"}, /{inv.slug}) sudah
          kamu isi dan preview. Pilih paket untuk mengaktifkannya — masa aktif dihitung
          sejak pembayaran berhasil, dan setelah aktif undangan dapat dipublikasikan
          dari Dashboard.
        </p>
        <div className="mt-8">
          <CheckoutClient packages={packages} activationFor={{ id: inv.id, name: inv.name, slug: inv.slug }} />
        </div>
      </div>
    );
  }

  if (sp.extend) {
    const inv = db.invitations.find((i) => i.id === sp.extend && i.userId === user.id);
    if (!inv) redirect("/dashboard");
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="font-display text-3xl">Perpanjang Masa Aktif</h1>
        <p className="mt-2 text-stone-600">
          Undangan <strong>{inv.name}</strong> (/{inv.slug}) — pilih paket perpanjangan.
          Jika undangan masih aktif, durasi ditambahkan dari tanggal berakhir saat ini;
          jika sudah expired, dihitung dari pembayaran berhasil.
        </p>
        <div className="mt-8">
          <CheckoutClient packages={packages} extensionFor={{ id: inv.id, name: inv.name, slug: inv.slug }} />
        </div>
      </div>
    );
  }

  const template = db.templates.find((t) => t.id === sp.template && t.status === "published");
  if (!template) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl">Template tidak ditemukan</h1>
        <Link href="/#katalog" className="mt-4 inline-block text-gold underline">Kembali ke katalog</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="font-display text-3xl">Checkout</h1>
      <div className="mt-6 flex gap-4 rounded-2xl border border-stone-200 bg-white p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={template.thumbnail} alt={template.name} className="h-20 w-24 rounded-xl object-cover" />
        <div>
          <h2 className="font-display text-xl">{template.name}</h2>
          <p className="text-sm text-stone-500">{template.description}</p>
        </div>
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl">Pilih Paket Durasi</h2>
      <CheckoutClient template={template} packages={packages} />
    </div>
  );
}
