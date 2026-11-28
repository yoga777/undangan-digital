"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { InvitationTemplate, TemplateCategory } from "@/lib/types";
import { formatRupiah } from "@/lib/format";
import DraftButton from "./DraftButton";

export default function CatalogClient({
  templates,
  categories,
  minPrice,
}: {
  templates: InvitationTemplate[];
  categories: TemplateCategory[];
  minPrice: number;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("semua");
  // Fase A — "Pasang nama kalian": preview tema menampilkan nama pengunjung.
  const [pria, setPria] = useState("");
  const [wanita, setWanita] = useState("");
  const nameQuery =
    pria.trim() || wanita.trim()
      ? `?${new URLSearchParams({
          ...(pria.trim() ? { pria: pria.trim() } : {}),
          ...(wanita.trim() ? { wanita: wanita.trim() } : {}),
        }).toString()}`
      : "";

  const filtered = useMemo(
    () =>
      templates.filter(
        (t) =>
          (cat === "semua" || t.categoryId === cat) &&
          (t.name + " " + t.description).toLowerCase().includes(query.toLowerCase())
      ),
    [templates, cat, query]
  );

  return (
    <div>
      <div className="mb-6 rounded-2xl border border-stone-200 bg-cream p-4">
        <p className="text-sm font-semibold">Pasang Nama Kalian</p>
        <p className="mt-0.5 text-xs text-stone-500">
          Tulis nama kalian: nama ini tampil di Preview tema, dan langsung terpakai sebagai nama mempelai di undanganmu saat menekan Coba Gratis.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            value={pria}
            onChange={(e) => setPria(e.target.value)}
            placeholder="Nama mempelai pria"
            className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm"
          />
          <input
            value={wanita}
            onChange={(e) => setWanita(e.target.value)}
            placeholder="Nama mempelai wanita"
            className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm"
          />
        </div>
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari template..."
          className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCat("semua")}
            className={`rounded-full px-4 py-2 text-sm font-medium ${cat === "semua" ? "bg-ink text-white" : "bg-white text-stone-600 border border-stone-300"}`}
          >
            Semua
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${cat === c.id ? "bg-ink text-white" : "bg-white text-stone-600 border border-stone-300"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && (
        <p className="py-10 text-center text-stone-500">Tidak ada template yang cocok dengan pencarian.</p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t) => (
          <article key={t.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.thumbnail} alt={t.name} className="h-48 w-full object-cover" loading="lazy" />
            <div className="p-5">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-stone-200" style={{ backgroundColor: t.config.primaryColor }} />
                <span className="text-xs uppercase tracking-wide text-stone-500">{t.config.accentLabel}</span>
              </div>
              <h3 className="mt-2 font-display text-xl">{t.name}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-stone-500">{t.description}</p>
              <p className="mt-3 text-sm font-semibold text-ink">
                Mulai {formatRupiah(minPrice)}
                <span className="font-normal text-stone-500"> / undangan</span>
              </p>
              <div className="mt-4 flex gap-2">
                <Link href={`/templates/${t.slug}${nameQuery}`} className="flex-1 rounded-full border border-ink px-4 py-2 text-center text-sm font-medium hover:bg-stone-50">
                  Preview
                </Link>
                <DraftButton templateId={t.id} wide groomName={pria} brideName={wanita} />
              </div>
              <Link href={`/checkout?template=${t.id}`} className="mt-2 block text-center text-xs font-medium text-stone-500 underline hover:text-ink">
                atau langsung beli paket
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
