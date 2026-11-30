// ---------------------------------------------------------------------------
// Origin (base URL) aplikasi yang diturunkan dari REQUEST yang masuk.
//
// Dulu base URL diambil dari env APP_URL dengan fallback
// "http://localhost:3000". Di produksi (Vercel) APP_URL sering belum diisi,
// sehingga tautan yang dibuat server — tautan verifikasi email, redirect
// URI Google OAuth, callback selesai Midtrans — menunjuk ke LOCALHOST dan
// rusak saat dibuka user di domain live.
//
// Aturan sekarang:
// 1. APP_URL tetap dihormati sebagai override eksplisit bila diisi.
// 2. Selain itu origin diturunkan dari request: header Origin lebih dulu,
//    lalu x-forwarded-proto + x-forwarded-host/host (di belakang proxy
//    seperti Vercel), terakhir origin dari URL request itu sendiri.
// 3. Di production, origin localhost tidak pernah dipakai untuk tautan
//    yang dilihat user: diturunkan ulang sebagai https:// + host header.
// ---------------------------------------------------------------------------

function isLocalHost(host: string): boolean {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
}

export function requestOrigin(req: Request): string {
  const override = (process.env.APP_URL ?? "").replace(/\/+$/, "");
  if (override) return override;

  const reqUrl = new URL(req.url);
  const host =
    req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? reqUrl.host;
  const proto = (
    req.headers.get("x-forwarded-proto") ?? reqUrl.protocol.replace(/:$/, "")
  )
    .split(",")[0]
    .trim();
  const production = process.env.NODE_ENV === "production";

  // 1) Header Origin (dikirim browser pada POST/fetch dari situs sendiri).
  const originHeader = req.headers.get("origin");
  if (originHeader) {
    try {
      const o = new URL(originHeader);
      if (!(production && isLocalHost(o.host))) return o.origin;
    } catch {
      // Origin tidak valid -> lanjut ke penurunan dari host header.
    }
  }

  // 2) Proto + host header (jalur normal di belakang proxy Vercel).
  if (production && isLocalHost(host)) {
    // Penjaga terakhir sesuai aturan: jangan pernah hasilkan tautan
    // http://localhost di production.
    return `https://${host}`;
  }
  return `${proto}://${host}`;
}
