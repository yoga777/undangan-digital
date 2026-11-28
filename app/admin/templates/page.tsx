import TemplatesManager, { type AdminTemplateRow, type CategoryOption } from "@/components/admin/TemplatesManager";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminTemplatesPage() {
  const db = await readDB();
  const rows: AdminTemplateRow[] = db.templates.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    categoryId: t.categoryId,
    categoryName: db.categories.find((c) => c.id === t.categoryId)?.name ?? "-",
    description: t.description,
    thumbnail: t.thumbnail,
    features: t.features,
    primaryColor: t.config.primaryColor,
    displayFont: t.config.displayFont,
    bodyFont: t.config.bodyFont,
    layout: t.config.layout,
    status: t.status,
    usageCount: db.invitations.filter((i) => i.templateId === t.id).length,
  }));
  const categories: CategoryOption[] = db.categories.map((c) => ({ id: c.id, name: c.name }));
  return (
    <div>
      <h1 className="font-display text-3xl">Template</h1>
      <p className="mt-1 text-stone-500">Kelola katalog template undangan: tambah, edit, terbitkan, arsipkan, atau hapus.</p>
      <div className="mt-6">
        <TemplatesManager templates={rows} categories={categories} />
      </div>
    </div>
  );
}
