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
  // Normalisasi dulu (trim + lowercase): nilai seperti "QRIS" atau
  // "qris " (spasi sisa salin-tempel di dashboard env) harus tetap
  // dikenali — tanpa ini mode diam-diam jatuh ke fallback dan halaman
  // pembayaran menampilkan jalur yang salah.
  const m = process.env.PAYMENT_MODE?.trim().toLowerCase();
  if (m === "qris") return "qris";
  if (m === "midtrans") return "midtrans";
  return isMidtransConfigured() ? "midtrans" : "demo";
}

export function isQrisMode(): boolean {
  return paymentMode() === "qris";
}

// Payload EMV QRIS STATIS milik owner (Yogalab, Service — DANA, NMID
// ID1026652435037, Jombang). Statis = tanpa nominal tertanam dan tanpa
// kedaluwarsa; pembeli memindai lalu mengetik nominal persis yang tampil
// di halaman pembayaran. Gambar QR-nya digenerate on-the-fly oleh route
// app/payment-qr.png/route.ts dari payload ini, jadi tidak ada file
// biner yang perlu disimpan di repo.
export const QRIS_STATIC_PAYLOAD =
  "00020101021126570011ID.DANA.WWW011893600915303753630302090375363030303UMI51440014ID.CO.QRIS.WWW0215ID10266524350370303UMI5204899953033605802ID5916Yogalab, Service6007Jombang61056145463041415";

// Sumber gambar QR untuk mode QRIS manual:
//   1. env PAYMENT_QR_IMAGE_URL (URL penuh / path publik), bila terisi.
//   2. route /payment-qr.png yang menggenerate QR dari QRIS_STATIC_PAYLOAD.
//   3. file statis public/payment-qr.png (gambar QRIS merchant milik owner),
//      bila file-nya benar-benar ada di disk.
// Bila semuanya tidak ada → null, dan halaman pembayaran menampilkan kotak
// placeholder yang jelas (tidak pernah ikon gambar rusak).
export function qrisQrImageSrc(): string | null {
  const url = process.env.PAYMENT_QR_IMAGE_URL?.trim();
  if (url) return url;
  if (QRIS_STATIC_PAYLOAD) return "/payment-qr.png";
  try {
    if (fs.existsSync(path.join(process.cwd(), "public", "payment-qr.png"))) {
      return "/payment-qr.png";
    }
  } catch {
    // Abaikan — perlakukan sebagai belum dipasang.
  }
  return null;
}
