// Keys and structure for value→word labels. The WORDS live in the translation
// files (src/i18n/messages/*.json → "labels"); read them with useLabels() in
// components or getLabels() in async server pages (src/i18n/labels*.ts).
import type { IdeaStatus, LicenseType } from "@/lib/types";

/** Translation keys can't contain "." (next-intl uses it for nesting), so "Apache-2.0" → "Apache-2_0". */
export const licenseKey = (l: LicenseType) => l.replace(/\./g, "_") as "MIT" | "Apache-2_0" | "GPL-3_0" | "freeware_personal" | "freeware_commercial" | "custom";

/** The five stations of the build line. Statuses map onto them. */
export const stations = [{ key: "idea" }, { key: "proposals" }, { key: "building" }, { key: "beta" }, { key: "released" }] as const;

export const statusStation: Record<IdeaStatus, number> = {
  open: 0,
  receiving_proposals: 1,
  builder_selected: 2,
  in_progress: 2,
  beta: 3,
  completed: 4,
  expired: 0,
  closed: 0,
  cancelled: 0,
};

/** Kinds of software people browse by. Each maps to a filter over products. */
export const kinds = [{ key: "desktop" }, { key: "mobile" }, { key: "web" }, { key: "templates" }, { key: "ai" }, { key: "extensions" }, { key: "scripts" }] as const;
export type KindKey = (typeof kinds)[number]["key"];
