import { Suspense } from "react";
import type { Metadata } from "next";
import { getIdeaTitles } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { IdeaForm } from "@/components/ideas/idea-form";

export const metadata: Metadata = { title: "Share an idea", description: "Describe the software you need in plain words." };

export default function NewIdeaPage(props: PageProps<"/ideas/new">) {
  return (
    <>
      <PageHeader title="Share an idea" intro="Describe the software you wish existed: a desktop tool, a phone app, a website, a template or a script. Makers will see it, and the community will upvote it." />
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
