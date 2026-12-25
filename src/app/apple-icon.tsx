import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center",
        justifyContent: "center", borderRadius: 40,
        background: "linear-gradient(145deg, #293847 0%, #1c2733 100%)",
      }}>
        <svg width="132" height="132" viewBox="0 0 128 128" fill="none">
          <defs><linearGradient id="g" x1="17" y1="12" x2="108" y2="115"><stop stopColor="#B9D7F8"/><stop offset=".55" stopColor="#7CC6DD"/><stop offset="1" stopColor="#6A9DE0"/></linearGradient></defs>
          <circle cx="55" cy="51" r="37" stroke="url(#g)" strokeWidth="9"/>
          <path d="M81 79L112 110" stroke="url(#g)" strokeWidth="13" strokeLinecap="round"/>
          <path d="M42 60L51 46L62 60L70 48" stroke="#E3F5FA" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="42" cy="60" r="5.5" fill="#82C8E1"/><circle cx="51" cy="46" r="5.5" fill="#8DBEF0"/><circle cx="62" cy="60" r="5.5" fill="#82C8E1"/><circle cx="70" cy="48" r="5.5" fill="#8DBEF0"/>
        </svg>
      </div>
    ),
    size
  );
}
