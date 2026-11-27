import Link from "next/link";
import CatalogClient from "@/components/CatalogClient";
import { formatRupiah, readDB } from "@/lib/store";
import { isMidtransConfigured } from "@/lib/midtrans";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDB();
  const templates = db.templates.filter((t) => t.status === "published");
  const packages = db.packages.filter((p) => p.status === "active");
  const minPrice = Math.min(...packages.map((p) => p.price));

  return (
    <div>
      {/* HERO */}
      <section className="bg-cream">
        <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:py-20">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Undangan Pernikahan Digital</p>
          <h1 className="mx-auto mt-4 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
            Buat Undangan Pernikahan Digitalmu Sendiri
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-stone-600">
            Pilih template, aktifkan paket, kustomisasi konten & desain, lalu bagikan link
            undangan ke tamu — tanpa perlu keahlian desain atau programming.
          </p>
          <div className="mx-auto mt-8 flex max-w-md flex-col justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap">
            <a href="#katalog" className="rounded-full bg-gold px-6 py-3 text-center text-sm font-semibold text-white hover:opacity-90">
              Lihat Katalog Template
            </a>
            <Link href="/invitation/andi-sinta" className="rounded-full border border-ink px-6 py-3 text-center text-sm font-medium hover:bg-white dark:hover:bg-slate-800">
              Lihat Contoh Undangan
            </Link>
          </div>
          {!isMidtransConfigured() && (
            <p className="mx-auto mt-6 max-w-lg rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              Mode DEMO aktif: pembayaran disimulasikan (label SANDBOX-SIMULASI) karena kunci
              Midtrans belum diatur. Akun demo — user@demo.id / user123 · admin@demo.id / admin123
            </p>
          )}
        </div>
      </section>

      {/* KATALOG */}
      <section id="katalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:py-14">
        <h2 className="font-display text-3xl">Katalog Template</h2>
        <p className="mb-8 mt-1 text-stone-500">Pilih desain yang paling menggambarkan hari bahagiamu.</p>
        <CatalogClient templates={templates} categories={db.categories} minPrice={minPrice} />
      </section>

      {/* PAKET */}
      <section id="paket" className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:py-14">
          <h2 className="text-center font-display text-3xl">Paket & Harga</h2>
          <p className="mb-10 mt-1 text-center text-stone-500">
            Masa aktif dihitung sejak pembayaran berhasil — bukan sejak pemesanan.
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            {packages.map((p) => (
              <div key={p.id} className="rounded-2xl border border-stone-200 bg-cream p-6 text-center">
                <h3 className="font-display text-xl">{p.name}</h3>
                <p className="mt-1 text-sm text-stone-500">{p.description}</p>
                <p className="mt-4 font-display text-3xl font-semibold">{formatRupiah(p.price)}</p>
                <p className="text-sm text-stone-500">{p.durationDays} hari masa aktif</p>
                <ul className="mt-4 space-y-1 text-sm text-stone-600">
                  {p.features.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h2 className="text-center font-display text-3xl">Cara Kerja</h2>
        <div className="mt-10 grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["1", "Pilih Template", "Telusuri katalog dan preview desain favoritmu."],
            ["2", "Pilih Paket & Bayar", "Paket 30/90/180 hari via QRIS, VA, atau e-wallet."],
            ["3", "Kustomisasi", "Isi data mempelai, acara, galeri, dan desain di editor."],
            ["4", "Publikasikan", "Bagikan link undanganmu ke seluruh tamu."],
          ].map(([n, t, d]) => (
            <div key={n}>
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gold font-display text-lg font-semibold text-white">{n}</div>
              <h3 className="mt-3 font-display text-lg">{t}</h3>
              <p className="mt-1 text-sm text-stone-500">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
