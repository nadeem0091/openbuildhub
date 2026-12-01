"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fieldErrorsFrom, formObject, type FormState } from "@/features/form-state";
import { passwordRule, usernameRule } from "@/features/auth/schema";

const httpsUrl = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), { error: "Must start with https://" })
  .transform((v) => v || null);

const profileSchema = z.object({
  displayName: z.string().trim().min(1, { error: "Enter your name." }).max(60),
  username: usernameRule,
  bio: z.string().trim().max(280, { error: "Use 280 characters or fewer." }).transform((v) => v || null),
  website: httpsUrl,
  location: z.string().trim().max(60).transform((v) => v || null),
  skills: z
    .string()
    .transform((v) => [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))])
    .refine((a) => a.length <= 12, { error: "Up to 12 skills." })
    .refine((a) => a.every((s) => s.length <= 30), { error: "Each skill must be 30 characters or fewer." }),
  support: httpsUrl,
});

/** Who is signed in? Verified on the server from the session JWT. */
async function requireUser() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub as string | undefined;
  return id ? { supabase, id } : null;
}

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("settings.profile");
  const me = await requireUser();
  if (!me) redirect("/login?next=/settings/profile");

  const parsed = profileSchema.safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  const v = parsed.data;

  // RLS + column grants make sure only these fields of the caller's own row can change.
  const { error } = await me.supabase
    .from("profiles")
    .update({ display_name: v.displayName, username: v.username, bio: v.bio, website_url: v.website, location_text: v.location, skills: v.skills, support_url: v.support })
    .eq("id", me.id);

  if (error) {
    if (error.code === "23505") return { ok: false, fieldErrors: { username: t("usernameTaken") } };
    return { ok: false, error: (await getTranslations("errors"))("generic") };
  }
  revalidatePath("/settings/profile");
  revalidatePath(`/makers/${v.username}`);
  return { ok: true, message: t("saved") };
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("settings.account");
  const me = await requireUser();
  if (!me) redirect("/login?next=/settings/account");

  const parsed = z.object({ password: passwordRule }).safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { error } = await me.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "reauthentication_needed" || error.code === "insufficient_aal") return { ok: false, error: t("recentLogin") };
    if (error.code === "same_password" || error.code === "weak_password") return { ok: false, fieldErrors: { password: (await getTranslations("auth"))("passwordHint") } };
    return { ok: false, error: (await getTranslations("errors"))("generic") };
  }
  return { ok: true, message: t("passwordSaved") };
}

export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("settings.account");
  const me = await requireUser();
  if (!me) redirect("/login?next=/settings/account");

  const { data: profile } = await me.supabase.from("profiles").select("username").eq("id", me.id).single();
  const typed = formData.get("confirm")?.toString().trim().toLowerCase();
  if (!profile || typed !== String(profile.username).toLowerCase()) return { ok: false, fieldErrors: { confirm: t("deleteMismatch") } };

  const { error } = await me.supabase.rpc("delete_my_account");
  if (error) return { ok: false, error: (await getTranslations("errors"))("generic") };
  await me.supabase.auth.signOut({ scope: "local" });
  redirect("/?account=deleted");
}
