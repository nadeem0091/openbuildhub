import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getMyProfile } from "@/features/profiles/queries";
import { Bell } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { AccountMenu } from "./account-menu";
import { amIModerator } from "@/features/moderation/queries";
import { getUnreadCount } from "@/features/notifications/queries";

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
  const [unread, isModerator] = await Promise.all([getUnreadCount(), amIModerator()]);
  const initials = profile.display_name.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return (
    <>
    <Link
      href="/notifications"
      className="relative ml-1 grid size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-hover hover:text-ink"
      aria-label={unread ? tSite("notificationsUnread", { count: unread }) : tSite("notifications")}
    >
      <Bell className="size-[18px]" aria-hidden />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-on-accent tabular">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
    <AccountMenu name={profile.display_name} username={profile.username} initials={initials} isModerator={isModerator} />
    </>
  );
}

export function AccountButtonFallback() {
  return <span className="ml-1 size-9 rounded-full bg-surface-muted" aria-hidden />;
}
