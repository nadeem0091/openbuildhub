import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getMyProfile } from "@/features/profiles/queries";
import { buttonClass } from "@/components/ui/primitives";

/**
 * Header account control. Reads the session, so it is rendered inside a
 * <Suspense> boundary (the rest of the header and page stay static).
 */
export async function AccountButton() {
  const t = await getTranslations("auth");
  const profile = await getMyProfile();
  if (!profile) {
    return (
      <Link href="/login" className={buttonClass("secondary", "md", "ml-1")}>
        {t("signIn")}
      </Link>
    );
  }
  const tSite = await getTranslations("site");
  const initials = profile.display_name.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return (
    <Link href="/settings/profile" className="ml-1 rounded-full" aria-label={tSite("accountSettings", { name: profile.display_name })} title={profile.display_name}>
      <span className="grid size-9 place-items-center rounded-full bg-[linear-gradient(150deg,var(--primary),var(--primary-active))] text-xs font-semibold text-on-accent ring-2 ring-bg">
        {initials}
      </span>
    </Link>
  );
}

export function AccountButtonFallback() {
  return <span className="ml-1 size-9 rounded-full bg-surface-muted" aria-hidden />;
}
