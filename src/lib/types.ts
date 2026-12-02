// Shapes mirror the planned database tables in docs/MASTER_PROMPT.md §12,
// so swapping the demo data for Supabase queries does not change components.

export type Platform = "windows" | "macos" | "linux" | "android" | "ios" | "web" | "extension" | "source";

export type TrustLevel = "new" | "contributor" | "trusted" | "verified";

export type BuildMethod = "hand_coded" | "ai_assisted" | "mostly_ai";

export type LicenseType =
  | "MIT"
  | "Apache-2.0"
  | "GPL-3.0"
  | "freeware_personal"
  | "freeware_commercial"
  | "custom";

export type IdeaStatus =
  | "open"
  | "receiving_proposals"
  | "builder_selected"
  | "in_progress"
  | "beta"
  | "completed"
  | "expired"
  | "closed"
  | "cancelled";

export interface Maker {
  username: string;
  displayName: string;
  bio: string;
  location: string;
  skills: string[];
  karma: number;
  trustLevel: TrustLevel;
  hue: number; // avatar tint, 0–360
  joined: string; // ISO date
  followers: number;
  supportUrl?: string;
}

export interface ScanSummary {
  scannedAt: string;
  clamav: "clean" | "detected" | "error";
  virustotal: { malicious: number; engines: number } | "unknown";
  sha256: string;
  signing: string; // human readable, e.g. "Signed by Hashmi Studio" / "Not signed"
  review: "moderator" | "auto";
}

/** A file hosted on OpenBuild Hub that passed the scanner (and a moderator, when needed). */
export interface HostedFile {
  id: string;
  name: string;
  sizeMb: number;
  sha256: string;
  scannedAt: string;
  scanned: boolean; // false = approved by a moderator without a virus scan
  signer: string | null;
  review: "moderator" | "auto";
  checks: { scanner: string; verdict: string; details: Record<string, unknown> }[];
}

export interface ProductVersion {
  version: string;
  date: string;
  notes: string;
  sizeMb?: number;
}

export type LinkKind = "github_releases" | "google_play" | "microsoft_store" | "app_store" | "testflight" | "chrome_web_store" | "firefox_addons" | "edge_addons" | "website" | "other";

export interface Product {
  id?: string; // database id (absent in the offline sample data)
  slug: string;
  kinds: import("@/lib/labels").KindKey[];
  title: string;
  tagline: string;
  description: string;
  category: string;
  platforms: Platform[];
  maker: string; // username
  rating: number;
  reviewCount: number;
  downloads: number;
  version: string;
  sizeMb?: number;
  released: string;
  updated: string;
  license: LicenseType;
  buildMethod: BuildMethod;
  openSource: boolean;
  repoUrl?: string;
  tags: string[];
  permissions: string[];
  hue: number;
  glyph: string; // 1–2 letter mark for the generated logo
  hosting: "hosted" | "external";
  externalSource?: string; // sample data only; database products use linkKind
  linkKind?: LinkKind;
  downloadUrl?: string;
  categorySlug?: string;
  scan?: ScanSummary; // sample data only
  files?: HostedFile[]; // database products: approved files of the latest version
  versions: ProductVersion[];
  forIdea?: string; // idea slug
  featured?: boolean;
}

export interface Proposal {
  id?: string; // database id (absent in the offline sample data)
  maker: string;
  pastWorkUrl?: string;
  date?: string;
  approach: string;
  stack: string;
  estimate: string;
  selected?: boolean;
}

export interface IdeaUpdate {
  date: string;
  progress: number;
  text: string;
  betaUrl?: string;
}

export interface IdeaComment {
  id: string;
  author: string; // username
  body: string;
  date: string;
}

export interface Idea {
  id?: string; // database id (absent in the offline sample data)
  slug: string;
  title: string;
  problem: string;
  wants: string;
  mustHave: string[];
  niceToHave: string[];
  platforms: Platform[];
  audience: string;
  author: string;
  votes: number;
  comments: number;
  status: IdeaStatus;
  created: string;
  proposals: Proposal[];
  updates: IdeaUpdate[];
  builtProduct?: string; // product slug
  solutions?: string[]; // other makers' product slugs that also solve it
  wantsToHelp?: boolean;
  releaseBy?: string; // ISO date: the builder is released if no update arrives by then
  closedReason?: string;
  mergedInto?: string; // slug of the idea that stayed
}

export interface Review {
  id?: string;
  product: string;
  author: string;
  rating: number;
  date: string;
  body: string;
  helpful: number;
}
