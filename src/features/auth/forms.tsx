"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Field, FormMessage, SubmitButton, Turnstile } from "@/components/forms";
import { initialFormState } from "@/features/form-state";
import { env, isEmailAuthOn } from "@/lib/env";
import { forgotPasswordAction, resetPasswordAction, signInAction, signInWithGoogleAction, signUpAction } from "./actions";

function GoogleButton({ next }: { next?: string }) {
  const t = useTranslations("auth");
  return (
    <form action={signInWithGoogleAction}>
      <input type="hidden" name="next" value={next ?? ""} />
      <button type="submit" className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md border border-line bg-surface text-[15px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-hover">
        <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
          <path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a5.9 5.9 0 0 1 0-11.8c1.82 0 3.04.78 3.74 1.45l2.55-2.46A9.6 9.6 0 0 0 12 2.4a9.6 9.6 0 1 0 0 19.2c5.54 0 9.2-3.89 9.2-9.37 0-.63-.07-1.11-.15-1.6z" />
        </svg>
        {t("google")}
      </button>
    </form>
  );
}

function Divider() {
  const t = useTranslations("auth");
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-ink-muted" aria-hidden>
      <span className="h-px flex-1 bg-line" /> {t("orContinueWith")} <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(signInAction, initialFormState);
  if (!isEmailAuthOn) return <GoogleOnly next={next} error={linkError ? t("googleFailed") : undefined} />;
  return (
    <>
      <GoogleButton next={next} />
      <Divider />
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label={t("email")} name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
        <Field label={t("password")} name="password" type="password" autoComplete="current-password" required error={state.fieldErrors?.password} />
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-primary-text underline-offset-4 hover:underline">
            {t("login.forgot")}
          </Link>
        </div>
        <Turnstile siteKey={env.turnstileSiteKey} resetKey={state} />
        <FormMessage error={state.error ?? (linkError ? t("reset.expired") : undefined)} />
        <SubmitButton>{t("login.submit")}</SubmitButton>
      </form>
    </>
  );
}

/** Google only: shown while email accounts are switched off. */
function GoogleOnly({ next, error, terms }: { next?: string; error?: string; terms?: boolean }) {
  const t = useTranslations("auth");
  return (
    <div className="space-y-4">
      <FormMessage error={error} />
      <GoogleButton next={next} />
      <p className="text-sm leading-relaxed text-ink-2">{t("googleOnly")}</p>
      {terms && <Terms />}
    </div>
  );
}

function Terms() {
  const t = useTranslations("auth");
  return (
    <p className="text-xs leading-relaxed text-ink-muted">
      {t.rich("signup.terms", {
        terms: (c) => <Link href="/terms" className="text-primary-text hover:underline">{c}</Link>,
        privacy: (c) => <Link href="/privacy" className="text-primary-text hover:underline">{c}</Link>,
      })}
    </p>
  );
}

export function SignUpForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(signUpAction, initialFormState);
  if (!isEmailAuthOn) return <GoogleOnly terms />;
  return (
    <>
      <GoogleButton />
      <Divider />
      <form action={action} className="space-y-4" noValidate>
        <Field label={t("displayName")} name="displayName" autoComplete="name" required maxLength={60} hint={t("displayNameHint")} error={state.fieldErrors?.displayName} />
        <Field
          label={t("username")}
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={30}
          pattern="[a-z0-9][a-z0-9-]{1,28}[a-z0-9]"
          autoCapitalize="none"
          spellCheck={false}
          hint={t("usernameHint", { example: "your-name" })}
          error={state.fieldErrors?.username}
        />
        <Field label={t("email")} name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
        <Field label={t("password")} name="password" type="password" autoComplete="new-password" required minLength={8} hint={t("passwordHint")} error={state.fieldErrors?.password} />
        <Turnstile siteKey={env.turnstileSiteKey} resetKey={state} />
        <FormMessage error={state.error} />
        <SubmitButton>{t("signup.submit")}</SubmitButton>
        <Terms />
      </form>
    </>
  );
}

export function ForgotForm({ expired }: { expired?: boolean }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(forgotPasswordAction, initialFormState);
  if (!isEmailAuthOn) return <GoogleOnly />;
  return (
    <form action={action} className="space-y-4" noValidate>
      {expired && !state.message && <FormMessage error={t("reset.expired")} />}
      <Field label={t("email")} name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
      <Turnstile siteKey={env.turnstileSiteKey} resetKey={state} />
      <FormMessage error={state.error} message={state.message} />
      <SubmitButton>{t("forgot.submit")}</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(resetPasswordAction, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label={t("password")} name="password" type="password" autoComplete="new-password" required minLength={8} hint={t("passwordHint")} error={state.fieldErrors?.password} />
      <FormMessage error={state.error} />
      <SubmitButton>{t("reset.submit")}</SubmitButton>
    </form>
  );
}
