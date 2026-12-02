import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PayDemoButton from "@/components/PayDemoButton";
import QrisConfirmButton from "@/components/QrisConfirmButton";
import SnapPayButton from "@/components/SnapPayButton";
import { getCurrentUser } from "@/lib/auth";
import { orderStatusLabel } from "@/lib/format";
import { isMidtransProduction, midtransClientKey, midtransSnapBase, midtransSnapJsUrl } from "@/lib/midtrans";
import { paymentMode, qrisQrImageSrc } from "@/lib/paymentMode";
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
  const mode = paymentMode();
  // Jalur pembayaran ditentukan oleh MODE AKTIF saat ini, bukan hanya
  // gateway yang tercatat saat order dibuat: di mode "qris" SEMUA order
  // tertunda bisa dibayar dengan memindai kode QR statis — termasuk order
  // yang dibuat sebelum mode diganti (kasus owner: order lama gateway
  // midtrans tanpa token Snap sempat jatuh ke tombol demo yang menolak).
  // Sebaliknya order yang memang dibuat sebagai qris-manual tetap
  // menampilkan QRIS walau mode sudah dikembalikan ke midtrans/demo.
  const qris = payment?.paymentGateway === "qris-manual" || mode === "qris";
  const qrSrc = qris ? qrisQrImageSrc() : null;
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
          <div className="flex justify-between"><dt className="text-stone-500">Status</dt><dd className="font-medium">{orderStatusLabel(order.status)}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Bayar sebelum</dt><dd>{formatDateID(order.expiredAt)}</dd></div>
          <div className="flex justify-between border-t border-stone-100 pt-3 text-base"><dt className="font-medium">Total</dt><dd className="font-display text-xl font-semibold">{formatRupiah(order.total)}</dd></div>
        </dl>

        {order.status === "paid" ? (
          <div className="mt-6 rounded-xl bg-green-50 px-4 py-3 text-center text-sm text-green-800">
            Pembayaran sudah terkonfirmasi dan undangan Anda sudah aktif.{" "}
            <Link href="/dashboard" className="font-semibold underline">Ke Dashboard</Link>
          </div>
        ) : order.status === "awaiting_confirmation" ? (
          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-4 text-center text-sm text-blue-800">
            <strong>Pembayaranmu menunggu konfirmasi admin.</strong>
            <br />
            Admin sedang memeriksa mutasi pembayaran QRIS Anda. Undangan akan aktif
            begitu pembayaran terverifikasi — Anda tidak perlu membayar lagi.{" "}
            <Link href="/dashboard" className="font-semibold underline">Ke Dashboard</Link>
            {payment?.proofImage && (
              <span className="mt-4 block">
                <span className="block text-xs font-semibold uppercase tracking-wide text-blue-600">Bukti pembayaran terkirim</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={payment.proofImage}
                  alt="Bukti transfer yang Anda kirim"
                  className="mx-auto mt-2 max-h-56 rounded-xl border border-blue-200 bg-white object-contain"
                />
              </span>
            )}
          </div>
        ) : qris ? (
          <div className="mt-6">
            <h2 className="text-center font-display text-xl">Bayar via QRIS</h2>
            <p className="mt-1 text-center text-sm text-stone-500">
              Kode QR ini bisa dipindai dengan semua aplikasi e-wallet dan mobile banking
              (GoPay, OVO, DANA, ShopeePay, BCA, BRI, Mandiri, dan lainnya).
            </p>
            {qrSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrSrc}
                alt="Kode QR pembayaran QRIS"
                className="mx-auto mt-5 w-64 max-w-full rounded-2xl border border-stone-200 bg-white p-2"
              />
            ) : (
              <div className="mx-auto mt-5 flex h-64 w-64 max-w-full items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 px-6 text-center text-sm text-stone-500">
                Kode QR belum dipasang — hubungi admin untuk menyelesaikan pembayaran.
              </div>
            )}
            <p className="mt-5 text-center text-sm text-stone-500">Masukkan nominal persis sebesar</p>
            <p className="text-center font-display text-4xl font-bold">{formatRupiah(order.total)}</p>
            <p className="mt-2 text-center text-sm text-stone-500">
              Bila aplikasi Anda mendukung catatan transfer, cantumkan nomor invoice{" "}
              <span className="font-mono font-medium text-stone-700">{order.orderNumber}</span>{" "}
              agar pembayaran Anda mudah dikenali.
            </p>
            <div className="mt-6">
              <QrisConfirmButton orderId={order.id} amount={order.total} orderNumber={order.orderNumber} />
            </div>
            <p className="mt-3 text-center text-xs text-stone-400">
              Setelah menekan tombol di atas, admin akan memeriksa mutasi dan mengaktifkan
              undangan Anda secara manual.
            </p>
          </div>
        ) : mode === "midtrans" && snapToken ? (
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
        ) : mode === "midtrans" ? (
          <div className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-4 text-center text-sm leading-relaxed text-red-800">
            <strong>Transaksi Midtrans untuk pesanan ini belum terbentuk.</strong>
            <br />
            Silakan buat pesanan baru dari halaman checkout, atau hubungi admin.{" "}
            <Link href="/dashboard" className="font-semibold underline">Ke Dashboard</Link>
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
