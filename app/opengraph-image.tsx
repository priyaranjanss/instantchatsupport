import { ImageResponse } from "next/og";

export const alt = "Instant Chat Support: an AI chatbot for your website, trained on your own content";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image used for every public page (see OG_IMAGE in lib/seo.ts). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0B1533 0%, #172554 60%, #1E3A8A 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: "#FACC15" }} />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>Instant Chat Support</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 980 }}>
            An AI chatbot for your website, trained on your own content
          </div>
          <div style={{ fontSize: 30, color: "rgba(255,255,255,0.75)", maxWidth: 980 }}>
            Shared inbox · Human handoff · Lead capture · WordPress plugin
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#FACC15", fontWeight: 600 }}>
          Free plan · Paid plans billed in INR · instantchatsupport.com
        </div>
      </div>
    ),
    size
  );
}
