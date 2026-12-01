import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getMyProfile } from "@/features/profiles/queries";
import { DeleteAccountForm, PasswordForm } from "@/features/profiles/forms";
import { signOutAction } from "@/features/auth/actions";
import { Bone } from "@/components/skeleton";
import { isSupabaseConfigured } from "@/lib/env";
import { NotConnected } from "../not-connected";

export default function AccountSettingsPage() {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <Suspense fallback={<Bone className="h-96 w-full" />}>
      <AccountSettings />
    </Suspense>
  );
}

async function AccountSettings() {
  const t = await getTranslations("settings.account");
  const profile = await getMyProfile();
  if (!profile) redirect("/login?next=/settings/account");
  return (
    <div className="space-y-10">
      <section aria-labelledby="pw-h" className="rounded-xl elev-1 p-5 sm:p-6">
        <h2 id="pw-h" className="font-display text-lg font-semibold text-ink">
          {t("passwordTitle")}
        </h2>
        <div className="mt-4">
          <PasswordForm />
        </div>
      </section>
      <section aria-labelledby="sess-h" className="rounded-xl elev-1 p-5 sm:p-6">
        <h2 id="sess-h" className="font-display text-lg font-semibold text-ink">
          {t("sessionsTitle")}
        </h2>
        <p className="mt-1.5 text-sm text-ink-2">{t("sessionsBody")}</p>
        <form action={signOutAction} className="mt-4">
          <input type="hidden" name="scope" value="global" />
          <button type="submit" className="inline-flex h-11 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink hover:border-line-strong">
            {t("signOutEverywhere")}
          </button>
        </form>
      </section>
      <section aria-labelledby="del-h" className="rounded-xl border border-[color-mix(in_oklab,var(--error)_35%,var(--border))] p-5 sm:p-6">
        <h2 id="del-h" className="font-display text-lg font-semibold text-error">
          {t("deleteTitle")}
        </h2>
        <p className="mt-1.5 text-sm text-ink-2">{t("deleteBody")}</p>
        <div className="mt-4 max-w-sm">
          <DeleteAccountForm username={profile.username} />
        </div>
      </section>
    </div>
  );
}
