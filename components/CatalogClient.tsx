"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { InvitationTemplate, TemplateCategory } from "@/lib/types";
import DraftButton from "./DraftButton";

export default function CatalogClient({
  templates,
  categories,
}: {
  templates: InvitationTemplate[];
  categories: TemplateCategory[];
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("semua");

  const filtered = useMemo(
    () =>
      templates.filter((t) => {
        const catName = categories.find((c) => c.id === t.categoryId)?.name ?? "";
        return (
          (cat === "semua" || t.categoryId === cat) &&
          (t.name + " " + t.description + " " + catName).toLowerCase().includes(query.toLowerCase())
        );
      }),
    [templates, categories, cat, query]
  );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:grid lg:grid-cols-3 lg:gap-6">
        <div className="flex flex-wrap gap-2 lg:col-span-2">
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
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kata kunci katalog, cth: Jawa Klasik"
          className="w-full rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm sm:w-80 sm:shrink-0 lg:w-full lg:shrink"
        />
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
              <h3 className="font-display text-xl">{t.name}</h3>
              <p className="mt-1 line-clamp-3 text-sm text-stone-500">{t.description}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <DraftButton templateId={t.id} wide />
                <Link href={`/templates/${t.slug}`} className="flex-1 rounded-full border border-ink px-4 py-2 text-center text-sm font-medium hover:bg-stone-50 hover:border-gold hover:text-gold active:border-gold active:text-gold">
                  Preview
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
