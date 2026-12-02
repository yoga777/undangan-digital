import OrdersManager, { type AdminOrderRow } from "@/components/admin/OrdersManager";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const db = await readDB();
  const rows: AdminOrderRow[] = db.orders.map((o) => {
    const item = o.items[0];
    const pkg = item ? db.packages.find((p) => p.id === item.packageId) : undefined;
    const tpl = item?.templateId ? db.templates.find((t) => t.id === item.templateId) : undefined;
    const itemLabel = item
      ? item.kind === "extension"
        ? `Perpanjangan ${pkg?.name ?? ""} (${item.durationDays} hari)`
        : `${tpl?.name ?? "Template"} · ${pkg?.name ?? ""} (${item.durationDays} hari)`
      : "-";
    const payment = db.payments.find((p) => p.orderId === o.id);
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      userEmail: db.users.find((u) => u.id === o.userId)?.email ?? o.userId,
      itemLabel,
      total: o.total,
      status: o.status,
      createdAt: o.createdAt,
      paidAt: o.paidAt,
      paymentGateway: payment?.paymentGateway ?? "-",
      paymentStatus: payment?.status ?? "-",
      externalReference: payment?.externalReference ?? null,
      proofImage: payment?.proofImage ?? null,
    };
  });
  return (
    <div>
      <h1 className="font-display text-3xl">Transaksi</h1>
      <p className="mt-1 text-stone-500">Monitor semua transaksi. Verifikasi manual menandai order lunas dan mengaktifkan undangan lewat jalur aktivasi resmi.</p>
      <div className="mt-6">
        <OrdersManager orders={rows} />
      </div>
    </div>
  );
}
