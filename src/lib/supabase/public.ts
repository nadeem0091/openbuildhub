import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Signed-out Supabase client for PUBLIC reads (published software, makers,
 * search). No cookies, no session — so results are the same for everyone and
 * can be cached with "use cache". Row Level Security still applies (anon role).
 * Never use this for anything personal; use lib/supabase/server.ts for that.
 */
let client: ReturnType<typeof createSupabaseClient<Database>> | null = null;

export function publicClient() {
  if (!isSupabaseConfigured) return null;
  client ??= createSupabaseClient<Database>(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
