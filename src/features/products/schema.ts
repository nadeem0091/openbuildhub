import { z } from "zod";

export const KINDS = ["desktop", "mobile", "web", "templates", "ai", "extensions", "scripts"] as const;
export const PLATFORMS = ["windows", "macos", "linux", "android", "ios", "web", "extension", "source"] as const;
export const LICENSES = ["MIT", "Apache-2.0", "GPL-3.0", "freeware_personal", "freeware_commercial", "custom"] as const;
export const BUILDS = ["hand_coded", "ai_assisted", "mostly_ai"] as const;
export const LINK_KINDS = ["github_releases", "google_play", "microsoft_store", "app_store", "testflight", "chrome_web_store", "firefox_addons", "edge_addons", "website", "other"] as const;

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), { error: "Must start with https://" });

/** A draft can be saved half-finished; submit_product in the database checks completeness. */
export const draftSchema = z.object({
  productId: z.uuid().optional(),
  title: z.string().trim().min(2, { error: "Use at least 2 characters." }).max(60),
  tagline: z.string().trim().max(160).default(""),
  description: z.string().trim().max(8000).default(""),
  category: z.string().trim().max(40).default(""),
  kinds: z.array(z.enum(KINDS)).max(3).default([]),
  platforms: z.array(z.enum(PLATFORMS)).default([]),
  tags: z.array(z.string().trim().toLowerCase().max(30)).max(8).default([]),
  license: z.enum(LICENSES).optional(),
  build: z.enum(BUILDS).optional(),
  openSource: z.boolean().default(false),
  repoUrl: httpsUrl.default(""),
  version: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z][0-9A-Za-z.+-]{0,29}$/, { error: "Use letters, numbers and dots, e.g. 1.0.0" })
    .default("1.0.0"),
  notes: z.string().trim().max(2000).default(""),
  linkUrl: httpsUrl.default(""),
});
export type DraftInput = z.input<typeof draftSchema>;

/** Guess the link type from the address so makers don't have to pick it. */
export function detectLinkKind(url: string): (typeof LINK_KINDS)[number] {
  const u = url.toLowerCase();
  if (u.includes("github.com") && u.includes("/releases")) return "github_releases";
  if (u.includes("play.google.com")) return "google_play";
  if (u.includes("apps.microsoft.com") || u.includes("microsoft.com/store")) return "microsoft_store";
  if (u.includes("testflight.apple.com")) return "testflight";
  if (u.includes("apps.apple.com")) return "app_store";
  if (u.includes("chromewebstore.google.com") || u.includes("chrome.google.com/webstore")) return "chrome_web_store";
  if (u.includes("addons.mozilla.org")) return "firefox_addons";
  if (u.includes("microsoftedge.microsoft.com")) return "edge_addons";
  if (u.startsWith("https://")) return "website";
  return "other";
}
