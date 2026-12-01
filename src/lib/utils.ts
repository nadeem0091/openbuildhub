import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

// Fixed locale + UTC so server and browser render the same string (no hydration mismatch).
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export function formatDate(iso: string) {
  return dateFmt.format(new Date(iso + (iso.length === 10 ? "T00:00:00Z" : "")));
}

/**
 * Product/maker tint. The stored hue (0–360) picks the nearest pair of
 * brand-palette colours, so every logo and avatar stays inside the palette.
 */
const tintPairs: [number, string, string][] = [
  [25, "madeira-red", "black-kirsch"],
  [70, "lyrical-copper", "madeira-red"],
  [175, "dark-emerald", "midnight-sapphire"],
  [215, "iguazu-blue", "salamanca-blue"],
  [250, "salamanca-blue", "dark-indigo"],
  [320, "belladonna-purple", "dark-indigo"],
  [361, "madeira-red", "black-kirsch"],
];
export function hueStyle(hue: number) {
  const [, a, b] = tintPairs.find(([max]) => hue % 360 < max)!;
  return { "--tint": `var(--c-${a})`, "--tint-2": `var(--c-${b})` } as React.CSSProperties;
}
