import { ImageResponse } from "next/og";

export const alt = "BPO Connect: BPO jobs in Bengaluru";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          padding: 80,
          background: "#0b1f4b",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 20,
              background: "#2563eb",
              borderBottom: "8px solid #14b8a6",
              fontSize: 64,
              fontWeight: 800,
            }}
          >
            B
          </div>
          <div style={{ display: "flex", marginLeft: 28, fontSize: 80, fontWeight: 800 }}>
            BPO<span style={{ color: "#14b8a6" }}>Connect</span>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 56, fontSize: 52, fontWeight: 700 }}>
          Find BPO jobs in Bengaluru
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 34, color: "#94a3b8" }}>
          Free for job seekers. Salary shown up front.
        </div>
      </div>
    ),
    { ...size }
  );
}