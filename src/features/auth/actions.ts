"use server";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { env, isEmailAuthOn } from "@/lib/env";
import { fieldErrorsFrom, formObject, type FormState } from "@/features/form-state";
import { forgotSchema, resetSchema, safeNext, signInSchema, signUpSchema } from "./schema";

const callback = (next: string) => `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;

function authErrorMessage(t: Awaited<ReturnType<typeof getTranslations<"auth">>>, error: { code?: string; status?: number; name?: string }, fallback: string) {
  const { code, status, name } = error;
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return t("tooMany");
  if (code === "captcha_failed") return t("captcha");
  // the sign-in service was too slow to answer: not the person's fault, so don't say "wrong password"
  // (slow or unreachable servers come back with a 5xx status or a "retryable" error and often no code)
  if (code === "request_timeout" || code === "unexpected_failure" || (status ?? 0) >= 500 || name === "AuthRetryableFetchError") return t("busy");
  return fallback;
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("auth");
  if (!isEmailAuthOn) return { ok: false, error: t("googleOnly") };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: t("notConfigured") };

  const parsed = signInSchema.safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  const { email, password, captcha, next } = parsed.data;

  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: captcha || undefined } });
  if (error) {
    if (error.code === "email_not_confirmed") return { ok: false, error: t("login.unconfirmed") };
    return { ok: false, error: authErrorMessage(t, error, t("login.failed")) };
  }
  redirect(safeNext(next));
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("auth");
  if (!isEmailAuthOn) return { ok: false, error: t("googleOnly") };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: t("notConfigured") };

  const parsed = signUpSchema.safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  const { displayName, username, email, password, captcha } = parsed.data;

  // Friendly early check. The database trigger still guarantees uniqueness.
  const { data: taken } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (taken) return { ok: false, fieldErrors: { username: (await getTranslations("settings.profile"))("usernameTaken") } };

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      captchaToken: captcha || undefined,
      emailRedirectTo: callback("/settings/profile"),
      data: { username, display_name: displayName },
    },
  });
  if (error) {
    if (error.code === "weak_password") return { ok: false, fieldErrors: { password: t("passwordHint") } };
    return { ok: false, error: authErrorMessage(t, error, t("signup.failed", { reason: error.message })) };
  }
  redirect("/auth/verify-email");
}

export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("auth");
  if (!isEmailAuthOn) return { ok: false, error: t("googleOnly") };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: t("notConfigured") };

  const parsed = forgotSchema.safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callback("/reset-password"),
    captchaToken: parsed.data.captcha || undefined,
  });
  if (error && (error.code === "captcha_failed" || error.code?.startsWith("over_"))) {
    return { ok: false, error: authErrorMessage(t, error, t("forgot.sent")) };
  }
  // Same answer whether or not the email has an account (no account discovery).
  return { ok: true, message: t("forgot.sent") };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("auth");
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: t("notConfigured") };

  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { ok: false, error: t("reset.expired") };

  const parsed = resetSchema.safeParse(formObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password" || error.code === "weak_password") return { ok: false, fieldErrors: { password: t("passwordHint") } };
    return { ok: false, error: authErrorMessage(t, error, (await getTranslations("errors"))("generic")) };
  }
  redirect("/settings/profile?saved=password");
}

export async function signInWithGoogleAction(formData: FormData) {
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const next = safeNext(formData.get("next")?.toString());
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOutAction(formData: FormData) {
  const supabase = await createClient();
  const scope = formData.get("scope") === "global" ? "global" : "local";
  if (supabase) await supabase.auth.signOut({ scope });
  redirect("/");
}
