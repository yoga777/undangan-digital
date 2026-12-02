import QRCode from "qrcode";
import { QRIS_STATIC_PAYLOAD } from "@/lib/paymentMode";

// Menggenerate gambar QR (PNG) dari payload QRIS statis owner pada saat
// diminta, lalu menyajikannya sebagai /payment-qr.png. Dengan cara ini
// tidak ada file gambar biner yang perlu disimpan di repo — payload EMV
// di lib/paymentMode.ts adalah satu-satunya sumber kebenaran, dan kode
// QR yang digenerate dari payload yang sama selalu terbaca identik oleh
// aplikasi pembayaran mana pun.
export async function GET() {
  const png = await QRCode.toBuffer(QRIS_STATIC_PAYLOAD, {
    type: "png",
    width: 1024,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#FFFFFF" },
  });
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
