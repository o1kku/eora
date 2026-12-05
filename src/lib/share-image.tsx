import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** A link-preview card in the site's light colors: the site's host, a title, and a line under it. */
export function shareImage(title: string, detail: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#fafaf9",
          color: "#1c1917",
        }}
      >
        <div style={{ fontSize: 32, color: "#b45309" }}>{new URL(site.url).host}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 80, lineHeight: 1.1, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 36, color: "#6b645f" }}>{detail}</div>
        </div>
      </div>
    ),
    size,
  );
}
