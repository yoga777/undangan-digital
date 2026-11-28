import CategoriesManager, { type AdminCategoryRow } from "@/components/admin/CategoriesManager";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const db = await readDB();
  const rows: AdminCategoryRow[] = db.categories.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    status: c.status,
    templateCount: db.templates.filter((t) => t.categoryId === c.id).length,
  }));
  return (
    <div>
      <h1 className="font-display text-3xl">Kategori Template</h1>
      <p className="mt-1 text-stone-500">Kelola kategori untuk mengelompokkan template di katalog.</p>
      <div className="mt-6">
        <CategoriesManager categories={rows} />
      </div>
    </div>
  );
}
