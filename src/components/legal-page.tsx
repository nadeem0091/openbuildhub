import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Info } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/utils";

/** Set to true once a lawyer has reviewed the legal texts (owner's step before promoting the site). */
export const LEGAL_REVIEWED = false;
export const LEGAL_UPDATED = "2026-12-02";

type Section = { h: string; p: string[] };

/** Renders a legal text from the messages: legal.<doc>.sections = [{ h, p: [...] }]. */
export async function LegalPage({ doc, children }: { doc: "terms" | "privacy"; children?: ReactNode }) {
  const t = await getTranslations("legal");
  const sections = t.raw(`${doc}.sections`) as Section[];
  return (
    <>
      <PageHeader title={t(`${doc}.title`)} intro={t(`${doc}.intro`)} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <LegalNotes />
        <nav aria-label={t("toc")} className="mt-6 rounded-lg border border-line p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t("toc")}</p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.h}>
                <a href={`#s${i + 1}`} className="text-primary-text hover:underline">
                  {s.h}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="mt-8 space-y-8">
          {sections.map((s, i) => (
            <section key={s.h} id={`s${i + 1}`} className="scroll-mt-28">
              <h2 className="font-display text-xl font-semibold text-ink">{s.h}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-2">
                {s.p.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        {children}
      </div>
    </>
  );
}

export async function LegalNotes() {
  const t = await getTranslations("legal");
  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-muted">{t("updated", { date: formatDate(LEGAL_UPDATED) })}</p>
      {!LEGAL_REVIEWED && (
        <p className="flex gap-2 rounded-lg bg-warning-bg px-3 py-2 text-xs leading-relaxed text-ink-2">
          <Info className="mt-0.5 size-3.5 shrink-0 text-copper" aria-hidden /> {t("draft")}
        </p>
      )}
    </div>
  );
}
