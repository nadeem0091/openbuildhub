import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type IdeaViewer = {
  signedIn: boolean;
  username: string | null;
  voted: boolean;
  myProposal: { id: string; status: string; approach: string; stack: string; estimate: string; pastWorkUrl: string } | null;
  /** the viewer's own published software, for "link your software" */
  myProducts: { id: string; title: string }[];
};

/** Everything about the current visitor's relation to one idea (rendered per request, inside Suspense). */
export const getIdeaViewer = cache(async (ideaId: string): Promise<IdeaViewer> => {
  const none: IdeaViewer = { signedIn: false, username: null, voted: false, myProposal: null, myProducts: [] };
  const supabase = await createClient();
  if (!supabase) return none;
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return none;
  const [profile, vote, proposal, products] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", uid).maybeSingle(),
    supabase.from("idea_votes").select("idea_id").eq("idea_id", ideaId).eq("user_id", uid).maybeSingle(),
    supabase.from("idea_proposals").select("id, status, approach, stack, estimate, past_work_url").eq("idea_id", ideaId).eq("maker_id", uid).maybeSingle(),
    supabase.from("products").select("id, title").eq("owner_id", uid).eq("status", "published").order("title"),
  ]);
  const p = proposal.data;
  return {
    signedIn: true,
    username: profile.data?.username ?? null,
    voted: Boolean(vote.data),
    myProposal: p ? { id: p.id, status: p.status, approach: p.approach, stack: p.stack, estimate: p.estimate, pastWorkUrl: p.past_work_url ?? "" } : null,
    myProducts: products.data ?? [],
  };
});
