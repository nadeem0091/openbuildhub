import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { PublishWizard } from "@/components/publish/wizard";
import { Bone } from "@/components/skeleton";
import { getCategories, isFileHostingOn, isScanRequired } from "@/lib/data";
import { getCurrentUserId } from "@/lib/supabase/server";
import { getMyDraft } from "@/features/products/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("publish");
  return { title: t("pageTitle"), description: t("pageMeta") };
}

export default async function PublishPage(props: PageProps<"/publish">) {
  const t = await getTranslations("publish");
  return (
    <>
      <PageHeader title={t("pageTitle")} intro={t("pageIntro")} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Suspense fallback={<Bone className="h-[560px] w-full rounded-xl" />}>
          <Wizard searchParams={props.searchParams} />
        </Suspense>
      </div>
    </>
  );
}

/** Reads the session (personal), so it renders per request inside Suspense. */
async function Wizard({ searchParams }: { searchParams: PageProps<"/publish">["searchParams"] }) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : undefined;
  const [userId, categories, hostingOn, scanRequired] = await Promise.all([getCurrentUserId(), getCategories(), isFileHostingOn(), isScanRequired()]);
  const initial = id && userId ? await getMyDraft(id) : undefined;
  if (id && userId && !initial) notFound();
  return <PublishWizard key={id ?? "new"} signedIn={Boolean(userId)} hostingOn={hostingOn} scanRequired={scanRequired} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} initial={initial ?? undefined} />;
}
