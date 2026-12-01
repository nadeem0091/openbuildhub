"use client";

import { useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { Field, FormMessage, SubmitButton, inputClass } from "@/components/forms";
import { initialFormState } from "@/features/form-state";
import { cn } from "@/lib/utils";
import { changePasswordAction, deleteAccountAction, updateProfileAction } from "./actions";
import type { MyProfile } from "./queries";

export function ProfileForm({ profile }: { profile: MyProfile }) {
  const t = useTranslations("settings.profile");
  const ta = useTranslations("auth");
  const [state, action] = useActionState(updateProfileAction, initialFormState);
  const bioId = useId();
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={ta("displayName")} name="displayName" defaultValue={profile.display_name} maxLength={60} required error={e.displayName} />
        <Field label={ta("username")} name="username" defaultValue={profile.username} maxLength={30} autoCapitalize="none" spellCheck={false} required error={e.username} />
      </div>
      <div>
        <label htmlFor={bioId} className="block text-sm font-medium text-ink">
          {t("bio")}
        </label>
        <p className="mt-1 text-[13px] text-ink-muted">{t("bioHint")}</p>
        <textarea id={bioId} name="bio" rows={3} maxLength={280} defaultValue={profile.bio ?? ""} className={cn(inputClass, "mt-2 resize-y")} aria-invalid={e.bio ? true : undefined} />
        {e.bio && <p className="mt-1.5 text-[13px] text-error">{e.bio}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("website")} name="website" type="url" inputMode="url" placeholder="https://" defaultValue={profile.website_url ?? ""} error={e.website} />
        <Field label={t("location")} name="location" maxLength={60} defaultValue={profile.location_text ?? ""} error={e.location} />
      </div>
      <Field label={t("skills")} name="skills" hint={t("skillsHint")} defaultValue={profile.skills.join(", ")} error={e.skills} />
      <Field label={t("support")} name="support" type="url" inputMode="url" placeholder="https://" hint={t("supportHint")} defaultValue={profile.support_url ?? ""} error={e.support} />
      <FormMessage error={state.error} message={state.message} />
      <div className="sm:w-48">
        <SubmitButton>{t("save")}</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const t = useTranslations("settings.account");
  const ta = useTranslations("auth");
  const [state, action] = useActionState(changePasswordAction, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label={t("newPassword")} name="password" type="password" autoComplete="new-password" minLength={8} hint={ta("passwordHint")} error={state.fieldErrors?.password} />
      <FormMessage error={state.error} message={state.message} />
      <div className="sm:w-56">
        <SubmitButton variant="secondary">{t("savePassword")}</SubmitButton>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ username }: { username: string }) {
  const t = useTranslations("settings.account");
  const [state, action] = useActionState(deleteAccountAction, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label={t("deleteConfirm")} name="confirm" placeholder={username} autoComplete="off" autoCapitalize="none" spellCheck={false} error={state.fieldErrors?.confirm} />
      <FormMessage error={state.error} />
      <button type="submit" className="inline-flex h-11 items-center rounded-md border border-[color-mix(in_oklab,var(--error)_45%,transparent)] bg-error-bg px-4 text-sm font-medium text-error transition-colors hover:border-error">
        {t("deleteButton")}
      </button>
    </form>
  );
}
