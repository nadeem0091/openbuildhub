import "server-only";
import { createClient } from "@/lib/supabase/server";

export type MyProfile = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  website_url: string | null;
  location_text: string | null;
  skills: string[];
  support_url: string | null;
  karma: number;
  trust_level: "new" | "contributor" | "trusted" | "verified";
  email: string | null;
};

/** The signed-in user's own profile, or null when signed out / not configured. */
export async function getMyProfile(): Promise<MyProfile | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims?.sub as string | undefined;
  if (!id) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, website_url, location_text, skills, support_url, karma, trust_level")
    .eq("id", id)
    .single();
  if (!data) return null;
  return { ...(data as Omit<MyProfile, "email">), email: (claims?.claims?.email as string | undefined) ?? null };
}
