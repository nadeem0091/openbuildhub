"use server";

import { updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function db() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

/** Database messages → plain words (keys in "ideaActions"). */
function explain(message: string, t: (k: string) => string) {
  const map: [RegExp, string][] = [
    [/daily idea limit/, "dailyLimit"],
    [/own idea/, "ownIdea"],
    [/not taking proposals/, "notTaking"],
    [/proposal locked/, "locked"],
    [/only the idea owner/, "onlyOwner"],
    [/builder already chosen/, "alreadyChosen"],
    [/only the selected builder/, "onlyBuilder"],
    [/publish the software first/, "publishFirst"],
    [/already the solution/, "alreadySolution"],
    [/comments are closed/, "commentsClosed"],
    [/too many comments/, "tooManyComments"],
    [/account suspended/, "suspended"],
    [/idea not open|not in progress|cannot cancel/, "notAllowed"],
    [/check constraint|violates/, "checkFields"],
  ];
  return t(map.find(([re]) => re.test(message))?.[1] ?? "failed");
}

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const https = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]);

const ideaSchema = z.object({
  title: text(6, 90),
  problem: text(20, 2000),
  wants: z.string().trim().max(2000),
  mustHave: z.array(z.string().trim().max(120)).max(8).refine((a) => a.some((x) => x.length > 0)),
  platforms: z.array(z.enum(["windows", "macos", "linux", "android", "ios", "web"])).max(6),
  audience: z.string().trim().max(200),
  wantsToHelp: z.boolean(),
});
export type IdeaInput = z.input<typeof ideaSchema>;

export async function postIdeaAction(input: IdeaInput): Promise<Result<{ slug: string }> & { fieldErrors?: Record<string, string> }> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  const parsed = ideaSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), t(`field.${String(i.path[0])}`)]));
    return { ok: false, error: t("checkFields"), fieldErrors };
  }
  const d = parsed.data;
  const { data, error } = await supabase.rpc("create_idea", {
    title: d.title, problem: d.problem, wants: d.wants, must_have: d.mustHave, nice_to_have: [], platforms: d.platforms,
    audience: d.audience, wants_to_help: d.wantsToHelp,
  });
  if (error || !data) return { ok: false, error: explain(error?.message ?? "", t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: { slug: data } };
}

export type Similar = { slug: string; title: string; votes: number; status: string };
export async function similarIdeasAction(q: string): Promise<Similar[]> {
  const query = q.trim().slice(0, 90);
  if (query.length < 6) return [];
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("similar_ideas", { q: query });
  return (data ?? []).map((r) => ({ slug: r.slug, title: r.title, votes: r.upvote_count, status: r.status }));
}

export async function toggleVoteAction(ideaId: string): Promise<Result<{ voted: boolean; votes: number }>> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  const { data, error } = await supabase.rpc("toggle_idea_vote", { iid: ideaId });
  if (error || !data?.[0]) return { ok: false, error: explain(error?.message ?? "", t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: { voted: data[0].voted, votes: data[0].votes } };
}

const proposalSchema = z.object({ ideaId: z.uuid(), approach: text(20, 2000), stack: text(2, 120), estimate: text(1, 60), pastWorkUrl: https });
export async function sendProposalAction(input: z.input<typeof proposalSchema>): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  const parsed = proposalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("proposalFields") };
  const d = parsed.data;
  const { error } = await supabase.rpc("send_proposal", { iid: d.ideaId, approach: d.approach, stack: d.stack, estimate: d.estimate, past_work_url: d.pastWorkUrl || undefined });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

/** Small one-argument actions that all follow the same shape. */
async function simple(fn: "withdraw_proposal" | "select_builder" | "cancel_idea", args: Record<string, string>): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  if (!Object.values(args).every((v) => z.uuid().safeParse(v).success)) return { ok: false, error: t("failed") };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.rpc(fn, args as any);
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}
export async function withdrawProposalAction(proposalId: string) {
  return simple("withdraw_proposal", { pid: proposalId });
}
export async function selectBuilderAction(proposalId: string) {
  return simple("select_builder", { pid: proposalId });
}
export async function cancelIdeaAction(ideaId: string) {
  return simple("cancel_idea", { iid: ideaId });
}

const updateSchema = z.object({ ideaId: z.uuid(), body: text(5, 2000), progress: z.number().int().min(0).max(100), betaUrl: https });
export async function postUpdateAction(input: z.input<typeof updateSchema>): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("updateFields") };
  const d = parsed.data;
  const { error } = await supabase.rpc("post_idea_update", { iid: d.ideaId, body: d.body, progress: d.progress, beta_url: d.betaUrl || undefined });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

/** "complete" = the builder's software finishes the idea; "solution" = anyone's software as an alternative. */
export async function linkSoftwareAction(ideaId: string, productId: string, as: "complete" | "solution"): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  if (!z.uuid().safeParse(ideaId).success || !z.uuid().safeParse(productId).success) return { ok: false, error: t("failed") };
  const { error } =
    as === "complete" ? await supabase.rpc("complete_idea", { iid: ideaId, product: productId }) : await supabase.rpc("add_idea_solution", { iid: ideaId, product: productId });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

const commentSchema = z.object({ ideaId: z.uuid(), body: text(2, 2000) });
export async function addCommentAction(input: z.input<typeof commentSchema>): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase) return { ok: false, error: t("signIn") };
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("commentFields") };
  // author_id is filled in by the database from the session
  const { error } = await supabase.from("comments").insert({ idea_id: parsed.data.ideaId, body: parsed.data.body } as never);
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

export async function deleteCommentAction(commentId: string): Promise<Result> {
  const t = await getTranslations("ideaActions");
  const supabase = await db();
  if (!supabase || !z.uuid().safeParse(commentId).success) return { ok: false, error: t("failed") };
  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) return { ok: false, error: t("failed") };
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}
