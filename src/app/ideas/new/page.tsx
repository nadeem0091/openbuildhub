import { Suspense } from "react";
import type { Metadata } from "next";
import { getIdeaTitles } from "@/lib/data";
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
  const existing = await getIdeaTitles();
  return <IdeaForm existing={existing} initialTitle={typeof t === "string" ? t.slice(0, 90) : ""} />;
}
