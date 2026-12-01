import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/features/auth/schema";

/**
 * Landing point for email confirmation, password reset and Google sign-in.
 * Supabase sends the user here with a one-time `code`, which we exchange for a
 * session cookie, then continue to `next` (same-site paths only).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const supabase = await createClient();

  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  const target = next === "/reset-password" ? "/forgot-password?error=expired" : "/login?error=link";
  return NextResponse.redirect(new URL(target, url.origin));
}
