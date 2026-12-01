import { ImageResponse } from "next/og";

// Gambar pratinjau tautan (WhatsApp, Facebook, Twitter/X) untuk seluruh
// platform — digenerate dari kode, tanpa file gambar statis.
export const alt = "UndanganKita — Platform Undangan Pernikahan Digital";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BLUE = "#2563EB";
const BLUE_DARK = "#1E40AF";
const INK = "#1F2937";
const MUTED = "#5B6472";
const BG = "#F7F9FC";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: BG,
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {/* Cincin dekoratif besar di kanan */}
        <div
          style={{
            position: "absolute",
            right: -260,
            top: 30,
            width: 460,
            height: 460,
            borderRadius: "50%",
            border: "26px solid rgba(37, 99, 235, 0.14)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -110,
            top: 330,
            width: 460,
            height: 460,
            borderRadius: "50%",
            border: "26px solid rgba(30, 64, 175, 0.10)",
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "72px 80px",
            width: 810,
          }}
        >
          {/* Logo: dua cincin + berlian */}
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", position: "relative", width: 92, height: 72 }}>
              <div
                style={{
                  position: "absolute",
                  left: 26,
                  top: 0,
                  width: 14,
                  height: 14,
                  backgroundColor: BLUE,
                  transform: "rotate(45deg)",
                  display: "flex",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 16,
                  width: 54,
                  height: 54,
                  borderRadius: "50%",
                  border: `7px solid ${BLUE}`,
                  display: "flex",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 36,
                  top: 16,
                  width: 54,
                  height: 54,
                  borderRadius: "50%",
                  border: `7px solid ${BLUE_DARK}`,
                  display: "flex",
                }}
              />
            </div>
            <div style={{ marginLeft: 22, fontSize: 40, fontWeight: 700, color: INK, display: "flex" }}>
              UndanganKita
            </div>
          </div>

          <div style={{ marginTop: 44, display: "flex", flexDirection: "column" }}>
            {["Buat Undangan", "Pernikahan Digitalmu", "Sendiri"].map((line) => (
              <div
                key={line}
                style={{ fontSize: 57, fontWeight: 700, lineHeight: 1.25, color: INK, display: "flex" }}
              >
                {line}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 30, display: "flex", flexDirection: "column" }}>
            {["Pilih template, isi data, bagikan ke tamu. Coba gratis", "— bayar hanya saat siap diaktifkan."].map((line) => (
              <div key={line} style={{ fontSize: 26, lineHeight: 1.5, color: MUTED, display: "flex" }}>
                {line}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 40, display: "flex" }}>
            {["9 Template Tema", "Mulai Rp49.000", "RSVP & QR Check-in"].map((label) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  marginRight: 16,
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: `2px solid ${BLUE}`,
                  color: BLUE,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
