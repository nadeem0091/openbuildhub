// Public configuration. Only NEXT_PUBLIC_* values may be read here, because this
// module is imported by browser code too. Secrets never go through this file.

export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "",
};

/** Email + password forms. NEXT_PUBLIC_EMAIL_AUTH=off leaves Google only (no working email sender yet). */
export const isEmailAuthOn = process.env.NEXT_PUBLIC_EMAIL_AUTH !== "off";

/** False until the owner has created a Supabase project and filled in .env.local. */
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey && !env.supabaseKey.startsWith("paste-"));
