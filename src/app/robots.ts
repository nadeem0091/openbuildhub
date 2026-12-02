import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/**
 * Owner's decision (1 Dec 2026): everyone is welcome — search engines and AI
 * crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, …) may read and
 * index every public page. Only private, per-user pages are excluded, because
 * they are useless to crawlers and only show a sign-in screen.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/settings", "/dashboard", "/auth/", "/reset-password", "/admin", "/api/"],
    },
    // sitemap.xml arrives in Phase 7 (SEO); listed here once it exists.
    host: env.siteUrl,
  };
}
