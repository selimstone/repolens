import { ImageResponse } from "next/og";

export const alt = "RepoLens — Codebase Intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", position: "relative",
        overflow: "hidden", alignItems: "center", justifyContent: "space-between",
        padding: "76px",
        background: "linear-gradient(135deg, #151b25 0%, #202b3a 58%, #162536 100%)",
        color: "#f0f4fb", fontFamily: "Arial, sans-serif",
      }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", opacity: 0.18, backgroundImage: "radial-gradient(#91a8c8 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div style={{ width: "64%", display: "flex", flexDirection: "column", gap: 25, zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 54, height: 54, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(145deg, #9bc5ff, #4f8edc)", color: "#152235", fontSize: 28, fontWeight: 800 }}>R</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, fontWeight: 750, letterSpacing: -1 }}>RepoLens</span>
              <span style={{ fontSize: 11, letterSpacing: 3, color: "#9bb0c9" }}>CODE INTELLIGENCE</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 24 }}>
            <span style={{ fontSize: 58, fontWeight: 750, lineHeight: 1.05, letterSpacing: -2 }}>See the structure</span>
            <span style={{ fontSize: 58, fontWeight: 750, lineHeight: 1.05, letterSpacing: -2, color: "#8bcfe0" }}>behind your code.</span>
          </div>
          <span style={{ fontSize: 22, color: "#bdc8d8", lineHeight: 1.4 }}>Architecture · Dependencies · Code health</span>
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
            {["JavaScript", "TypeScript", "Python", "Java", "Go", "Rust"].map((item) => (
              <span key={item} style={{ border: "1px solid #53677f", color: "#cfdae9", borderRadius: 999, padding: "8px 14px", fontSize: 14 }}>{item}</span>
            ))}
          </div>
        </div>
        <div style={{ width: 310, height: 310, borderRadius: 74, border: "1px solid #6f97bd", background: "linear-gradient(145deg, #263c55, #172637)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1, boxShadow: "0 30px 80px rgba(0,0,0,.25)" }}>
          <div style={{ width: 210, height: 210, borderRadius: 999, border: "16px solid #8cc4e8", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", boxShadow: "0 0 42px rgba(108,192,218,.2)" }}>
            <div style={{ display: "flex", width: 70, height: 70, borderRadius: 999, background: "#80c9dc" }} />
            <div style={{ position: "absolute", top: 88, left: 36, width: 18, height: 74, background: "#80c9dc", transform: "rotate(-52deg)", borderRadius: 20 }} />
            <div style={{ position: "absolute", top: 88, right: 36, width: 18, height: 74, background: "#80c9dc", transform: "rotate(52deg)", borderRadius: 20 }} />
            <div style={{ position: "absolute", bottom: 10, left: 15, width: 38, height: 38, borderRadius: 999, background: "#5f9fe0", border: "5px solid #233d56" }} />
            <div style={{ position: "absolute", bottom: 10, right: 15, width: 38, height: 38, borderRadius: 999, background: "#5f9fe0", border: "5px solid #233d56" }} />
          </div>
        </div>
      </div>
    ),
    size
  );
}
