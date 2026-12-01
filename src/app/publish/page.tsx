import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { PublishWizard } from "@/components/publish/wizard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("publish");
  return { title: t("pageTitle"), description: t("pageMeta") };
}

export default async function PublishPage() {
  const t = await getTranslations("publish");
  return (
    <>
      <PageHeader title={t("pageTitle")} intro={t("pageIntro")} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <PublishWizard />
      </div>
    </>
  );
}
