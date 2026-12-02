import { Suspense } from "react";
import type { Metadata } from "next";
import { getIdeaTitles } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUserId } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { IdeaForm } from "@/components/ideas/idea-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ideaForm");
  return { title: t("pageTitle"), description: t("pageMeta") };
}

export default async function NewIdeaPage(props: PageProps<"/ideas/new">) {
  const t = await getTranslations("ideaForm");
  return (
    <>
      <PageHeader title={t("pageTitle")} intro={t("pageIntro")} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Suspense fallback={<div className="h-[600px]" />}>
          <FormWithTitle searchParams={props.searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function FormWithTitle({ searchParams }: { searchParams: PageProps<"/ideas/new">["searchParams"] }) {
  const t = (await searchParams).title;
  // With the database, similar ideas come from Postgres (pg_trgm) instead of a list sent to the browser.
  const existing = isSupabaseConfigured ? [] : await getIdeaTitles();
  const signedIn = Boolean(await getCurrentUserId());
  return <IdeaForm existing={existing} signedIn={signedIn} initialTitle={typeof t === "string" ? t.slice(0, 90) : ""} />;
}
