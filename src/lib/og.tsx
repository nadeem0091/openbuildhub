import { ImageResponse } from "next/og";

/**
 * Share images (Open Graph). ImageResponse can't read CSS variables, so the brand
 * colours are repeated here from src/app/tokens.css (--c-* values). Keep them in sync.
 */
export const BRAND = {
  diamondBlack: "#0b0d10",
  midnightSapphire: "#14213d",
  arcticWhite: "#f4f6f7",
  silverHaze: "#b3b7bb",
  tempestGrey: "#6e7275",
  iguazuBlue: "#3a7ca5",
  lyricalCopper: "#8a4b2f",
  darkEmerald: "#0f3b2e",
} as const;

export const OG_SIZE = { width: 1200, height: 630 };

/** One layout for every share card: a badge, a big title, a line of text, small footer facts. */
export function ogCard({ badge, title, text, facts, mark, hue }: { badge: string; title: string; text: string; facts: string[]; mark?: string; hue?: number }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: `linear-gradient(135deg, ${BRAND.diamondBlack} 0%, ${BRAND.midnightSapphire} 100%)`,
          color: BRAND.arcticWhite,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: BRAND.silverHaze }}>
          <div style={{ display: "flex", width: 44, height: 44, borderRadius: 12, background: BRAND.iguazuBlue, alignItems: "center", justifyContent: "center", color: BRAND.arcticWhite, fontSize: 26, fontWeight: 700 }}>[ ]</div>
          <span style={{ color: BRAND.arcticWhite, fontWeight: 700 }}>OpenBuild Hub</span>
          <span style={{ marginLeft: 12, padding: "6px 16px", borderRadius: 999, border: `2px solid ${BRAND.lyricalCopper}`, color: BRAND.arcticWhite, fontSize: 22 }}>{badge}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          {mark && (
            <div
              style={{
                display: "flex",
                width: 170,
                height: 170,
                flexShrink: 0,
                borderRadius: 40,
                alignItems: "center",
                justifyContent: "center",
                fontSize: 76,
                fontWeight: 700,
                color: BRAND.arcticWhite,
                background: `linear-gradient(150deg, hsl(${hue ?? 205} 45% 42%), hsl(${hue ?? 205} 50% 22%))`,
              }}
            >
              {mark}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontSize: title.length > 40 ? 58 : 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{title.slice(0, 80)}</div>
            <div style={{ fontSize: 30, color: BRAND.silverHaze, lineHeight: 1.3 }}>{text.slice(0, 140)}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 28, fontSize: 24, color: BRAND.silverHaze }}>
          {facts.filter(Boolean).map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
