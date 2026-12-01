import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PayDemoButton from "@/components/PayDemoButton";
import SnapPayButton from "@/components/SnapPayButton";
import { getCurrentUser } from "@/lib/auth";
import { isMidtransConfigured, isMidtransProduction, midtransClientKey, midtransSnapBase, midtransSnapJsUrl } from "@/lib/midtrans";
import { formatDateID, formatRupiah, readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { orderId } = await params;
  const db = await readDB();
  const order = db.orders.find((o) => o.id === orderId && (o.userId === user.id || user.role === "admin"));
  if (!order) notFound();
  const item = order.items[0];
  const pkg = db.packages.find((p) => p.id === item?.packageId);
  const tpl = item?.templateId ? db.templates.find((t) => t.id === item.templateId) : null;
  const payment = db.payments.find((p) => p.orderId === order.id);
  const midtrans = isMidtransConfigured();
  // Token Snap untuk popup: order baru menyimpannya di snapToken; order lama
  // (sebelum popup) menyimpannya di externalReference — keduanya token yang sama.
  const snapToken = payment?.snapToken ?? payment?.externalReference ?? null;
  const snapRedirectUrl =
    payment?.snapRedirectUrl ??
    (snapToken ? `${midtransSnapBase()}/snap/v2/vtweb/${snapToken}` : null);

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-center font-display text-3xl">Pembayaran</h1>
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-stone-500">Nomor Invoice</dt><dd className="font-mono font-medium">{order.orderNumber}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Jenis</dt><dd>{item?.kind === "extension" ? "Perpanjangan undangan" : item?.kind === "activation" ? `Aktivasi draft${tpl ? " — " + tpl.name : ""}` : `Undangan baru${tpl ? " — " + tpl.name : ""}`}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Paket</dt><dd>{pkg?.name} ({pkg?.durationDays} hari)</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Status</dt><dd className="font-medium capitalize">{order.status}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Bayar sebelum</dt><dd>{formatDateID(order.expiredAt)}</dd></div>
          <div className="flex justify-between border-t border-stone-100 pt-3 text-base"><dt className="font-medium">Total</dt><dd className="font-display text-xl font-semibold">{formatRupiah(order.total)}</dd></div>
        </dl>

        {order.status === "paid" ? (
          <div className="mt-6 rounded-xl bg-green-50 px-4 py-3 text-center text-sm text-green-800">
            Pembayaran sudah terkonfirmasi dan undangan Anda sudah aktif.{" "}
            <Link href="/dashboard" className="font-semibold underline">Ke Dashboard</Link>
          </div>
        ) : midtrans && snapToken ? (
          <div className="mt-6">
            <p className="mb-4 text-center text-sm text-stone-500">
              Transaksi Midtrans{isMidtransProduction() ? "" : " (sandbox)"} sudah dibuat. Klik tombol
              di bawah — pembayaran selesai di <strong>popup</strong> aman Midtrans tanpa meninggalkan
              halaman ini, dan aktivasi terjadi otomatis via webhook terverifikasi.
            </p>
            <SnapPayButton
              snapToken={snapToken}
              snapJsUrl={midtransSnapJsUrl()}
              clientKey={midtransClientKey()}
              redirectUrl={snapRedirectUrl}
            />
          </div>
        ) : (
          <div className="mt-6">
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              <strong>DEMO / SANDBOX-SIMULASI:</strong> Kunci Midtrans belum diatur, jadi tombol
              di bawah mensimulasikan pembayaran berhasil (QRIS/VA/e-wallet). Simulasi ini
              memanggil fungsi aktivasi yang sama persis dengan webhook Midtrans terverifikasi
              di produksi.
            </div>
            <PayDemoButton orderId={order.id} />
          </div>
        )}
      </div>
    </div>
  );
}
