import fs from "fs";
import path from "path";
import { isMidtransConfigured } from "./midtrans";

// ---------------------------------------------------------------------------
// Mode pembayaran aktif, dipilih lewat env PAYMENT_MODE:
//   "qris"     → pembayaran manual via kode QR statis (QRIS): pembeli scan,
//                transfer nominal persis, klik "Saya Sudah Bayar", lalu admin
//                memverifikasi mutasi & menekan "Tandai Lunas" di dashboard
//                admin (memanggil activateOrder() yang sama). TIDAK ada
//                transaksi Snap yang dibuat sama sekali.
//   "midtrans" → Midtrans Snap (popup Snap.js) seperti biasa.
// Bila PAYMENT_MODE tidak diatur, perilaku lama dipertahankan: Midtrans bila
// MIDTRANS_SERVER_KEY terisi, selain itu mode DEMO (simulasi berlabel).
// ---------------------------------------------------------------------------

export type PaymentMode = "qris" | "midtrans" | "demo";

export function paymentMode(): PaymentMode {
  const m = process.env.PAYMENT_MODE;
  if (m === "qris") return "qris";
  if (m === "midtrans") return "midtrans";
  return isMidtransConfigured() ? "midtrans" : "demo";
}

export function isQrisMode(): boolean {
  return paymentMode() === "qris";
}

// Sumber gambar QR untuk mode QRIS manual:
//   1. env PAYMENT_QR_IMAGE_URL (URL penuh / path publik), bila terisi.
//   2. file statis public/payment-qr.png (gambar QRIS merchant milik owner),
//      bila file-nya benar-benar ada di disk.
// Bila keduanya tidak ada → null, dan halaman pembayaran menampilkan kotak
// placeholder yang jelas (tidak pernah ikon gambar rusak).
export function qrisQrImageSrc(): string | null {
  const url = process.env.PAYMENT_QR_IMAGE_URL?.trim();
  if (url) return url;
  try {
    if (fs.existsSync(path.join(process.cwd(), "public", "payment-qr.png"))) {
      return "/payment-qr.png";
    }
  } catch {
    // Abaikan — perlakukan sebagai belum dipasang.
  }
  return null;
}
