import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { getMyProfile } from "@/features/profiles/queries";
import { ProfileForm } from "@/features/profiles/forms";
import { Bone } from "@/components/skeleton";
import { isSupabaseConfigured } from "@/lib/env";
import { getLabels } from "@/i18n/labels-server";
import { NotConnected } from "../not-connected";
import { useTranslations } from "next-intl";

export default function ProfileSettingsPage() {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ProfileSettings />
    </Suspense>
  );
}

async function ProfileSettings() {
  const t = await getTranslations("settings.profile");
  const profile = await getMyProfile();
  if (!profile) redirect("/login?next=/settings/profile");
  const L = await getLabels();
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[15px] text-ink-2">{t("intro")}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {t("status", { trust: L.trust[profile.trust_level], karma: profile.karma })}
            {profile.email ? `, ${profile.email}` : ""}
          </p>
        </div>
        <Link href={`/makers/${profile.username}`} className="inline-flex items-center gap-1.5 text-sm text-primary-text hover:underline">
          {t("viewPublic")} <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ProfileForm profile={profile} />
    </section>
  );
}

function FormSkeleton() {
  const t = useTranslations("common");
  return (
    <div className="space-y-5" aria-busy="true" aria-label={t("loading")}>
      <Bone className="h-4 w-64" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Bone className="h-[70px]" />
        <Bone className="h-[70px]" />
      </div>
      <Bone className="h-28" />
      <Bone className="h-[70px]" />
    </div>
  );
}
