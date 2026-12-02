import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Flag } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { LegalNotes } from "@/components/legal-page";
import { LegalRequestForm } from "@/features/legal/request-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.copyright");
  return { title: t("title"), description: t("meta"), alternates: { canonical: "/copyright" } };
}

export default async function CopyrightPage() {
  const t = await getTranslations("legal.copyright");
  const steps = t.raw("steps") as string[];
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="form-h" className="rounded-xl elev-1 p-5 sm:p-6">
          <h2 id="form-h" className="mb-4 font-display text-xl font-semibold text-ink">{t("formTitle")}</h2>
          <LegalRequestForm />
        </section>
        <aside className="space-y-5">
          <LegalNotes />
          <section>
            <h2 className="font-medium text-ink">{t("how")}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
              {steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
          <p className="flex gap-2 rounded-lg border border-line p-3 text-sm text-ink-2">
            <Flag className="mt-0.5 size-4 shrink-0 text-ruby" aria-hidden /> {t("abuse")}
          </p>
        </aside>
      </div>
    </>
  );
}
