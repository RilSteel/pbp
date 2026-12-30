import { ImageResponse } from "next/og";

export const alt = "Fhreiz Fragrance — Ensiklopedia Parfum Indonesia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #14100d 0%, #221a14 100%)",
          color: "#f5efe7",
          fontFamily: "Georgia, serif",
          padding: 60,
        }}
      >
        <div style={{ fontSize: 96, marginBottom: 24, opacity: 0.9 }}>🖤</div>
        <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: 2, textAlign: "center" }}>
          Fhreiz Fragrance
        </div>
        <div
          style={{
            fontSize: 28,
            marginTop: 20,
            letterSpacing: 6,
            textTransform: "uppercase",
            opacity: 0.75,
            textAlign: "center",
          }}
        >
          Katalog Parfum Indonesia
        </div>
      </div>
    ),
    { ...size }
  );
}
