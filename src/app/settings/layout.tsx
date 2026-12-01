import type { ReactNode } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SettingsNav } from "@/features/profiles/settings-nav";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("settings");
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink">{t("title")}</h1>
      <div className="mt-6">
        <SettingsNav />
      </div>
      <div className="pt-8">{children}</div>
    </div>
  );
}
