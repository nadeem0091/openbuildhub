import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { getMyNotifications } from "@/features/notifications/queries";
import { NotificationList } from "@/features/notifications/list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return { title: t("title"), robots: { index: false } };
}

export default async function NotificationsPage() {
  const t = await getTranslations("notifications");
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <h1 className="mb-6 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">{t("title")}</h1>
      <Suspense fallback={<Bone className="h-64 w-full rounded-xl" />}>
        <Mine />
      </Suspense>
    </div>
  );
}

async function Mine() {
  const notes = await getMyNotifications();
  if (!notes) redirect("/login?next=/notifications");
  return <NotificationList notes={notes} />;
}
