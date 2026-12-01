import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PublishWizard } from "@/components/publish/wizard";

export const metadata: Metadata = { title: "Publish your work", description: "Publish desktop software, mobile apps, websites, templates, AI tools, extensions or scripts for free." };

export default function PublishPage() {
  return (
    <>
      <PageHeader title="Publish your work" intro="Desktop software, a phone app, a website, a template, an AI tool or a script. Publishing is free. Four short steps." />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <PublishWizard />
      </div>
    </>
  );
}
