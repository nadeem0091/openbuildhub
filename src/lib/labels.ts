// UI strings that map data values to words. Kept in one place so the i18n
// layer (next-intl, Phase 1) can take them over without hunting through components.
import type { BuildMethod, IdeaStatus, LicenseType, Platform, TrustLevel } from "@/lib/types";

export const platformLabel: Record<Platform, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  web: "Web",
  extension: "Extension",
  source: "Source & templates",
};

export const trustLabel: Record<TrustLevel, string> = {
  new: "New maker",
  contributor: "Contributor",
  trusted: "Trusted",
  verified: "Verified maker",
};

export const buildLabel: Record<BuildMethod, string> = {
  hand_coded: "Hand-coded",
  ai_assisted: "AI-assisted",
  mostly_ai: "Mostly AI-built",
};

export const licenseLabel: Record<LicenseType, { name: string; plain: string }> = {
  MIT: { name: "MIT", plain: "Free to use, change and share, even commercially. Keep the copyright notice." },
  "Apache-2.0": { name: "Apache 2.0", plain: "Free to use, change and share, even commercially. Includes a patent grant." },
  "GPL-3.0": { name: "GPL 3.0", plain: "Free to use and change. If you share a changed version, it must stay open source." },
  freeware_personal: { name: "Freeware — personal use", plain: "Free for personal use. Ask the maker before using it in a business." },
  freeware_commercial: { name: "Freeware — commercial OK", plain: "Free for personal and business use. You may not resell it." },
  custom: { name: "Custom licence", plain: "Read the maker's licence before using it." },
};

/** The five stations of the build line. Statuses map onto them. */
export const stations = [
  { key: "idea", label: "Idea" },
  { key: "proposals", label: "Proposals" },
  { key: "building", label: "Building" },
  { key: "beta", label: "Beta" },
  { key: "released", label: "Released" },
] as const;

export const statusStation: Record<IdeaStatus, number> = {
  open: 0,
  receiving_proposals: 1,
  builder_selected: 2,
  in_progress: 2,
  beta: 3,
  completed: 4,
};

export const statusLabel: Record<IdeaStatus, string> = {
  open: "Open",
  receiving_proposals: "Receiving proposals",
  builder_selected: "Builder selected",
  in_progress: "In progress",
  beta: "Beta testing",
  completed: "Built",
};

/** Kinds of software people browse by. Each maps to a filter over products. */
export const kinds = [
  { key: "desktop", label: "Desktop software", hint: "Windows, macOS, Linux" },
  { key: "mobile", label: "Mobile apps", hint: "Android APK, iOS store links" },
  { key: "web", label: "Websites & web apps", hint: "Live sites and source" },
  { key: "templates", label: "Templates", hint: "Website, document and UI kits" },
  { key: "ai", label: "AI tools & prompts", hint: "Local models, agents, prompt packs" },
  { key: "extensions", label: "Browser extensions", hint: "Chrome, Firefox, Edge" },
  { key: "scripts", label: "Scripts & source code", hint: "Python, PowerShell, starters" },
] as const;
export type KindKey = (typeof kinds)[number]["key"];
