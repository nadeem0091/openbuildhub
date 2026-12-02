import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * It acts as the signed-in user (cookie session), so Row Level Security applies.
 * Returns null when Supabase is not configured yet.
 */
export async function createClient() {
  if (!isSupabaseConfigured) return null;
  // Personal data: always render per request (the session check reads the clock).
  await connection();
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy
          // (src/proxy.ts) refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}

/**
 * The verified current user id (from a signature-checked JWT), or null.
 * Use this for every authorization decision — never trust ids sent by the browser.
 */
export async function getCurrentUserId() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}
