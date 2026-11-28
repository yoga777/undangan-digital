import PackagesManager, { type AdminPackageRow } from "@/components/admin/PackagesManager";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage() {
  const db = await readDB();
  const rows: AdminPackageRow[] = db.packages.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    durationDays: p.durationDays,
    price: p.price,
    features: p.features,
    status: p.status,
    orderCount: db.orders.filter((o) => o.items.some((i) => i.packageId === p.id)).length,
  }));
  return (
    <div>
      <h1 className="font-display text-3xl">Paket</h1>
      <p className="mt-1 text-stone-500">Kelola paket harga & durasi akses undangan.</p>
      <div className="mt-6">
        <PackagesManager packages={rows} />
      </div>
    </div>
  );
}
