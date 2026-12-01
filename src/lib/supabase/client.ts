"use client";

import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

/** Supabase client for Client Components (sessions are stored in cookies). */
export function createClient() {
  return createBrowserClient(env.supabaseUrl, env.supabaseKey);
}
