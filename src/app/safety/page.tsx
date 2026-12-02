import type { Metadata } from "next";
import { Ban, CloudUpload, Eye, FileSearch, Fingerprint, Flag, Lock, ScanLine, ShieldCheck, UserCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { isScanRequired } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("safety");
  return { title: t("title"), description: t("meta") };
}

const pipeline = [
  { key: "quarantine", icon: CloudUpload },
  { key: "fingerprint", icon: Fingerprint },
  { key: "type", icon: FileSearch },
  { key: "scan", icon: ScanLine },
  { key: "signer", icon: Lock },
  { key: "review", icon: UserCheck },
  { key: "published", icon: ShieldCheck },
] as const;

export default async function SafetyPage() {
  const t = await getTranslations("safety");
  const never = t.raw("never") as string[];
  const scanRequired = await isScanRequired();
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {!scanRequired && <p className="mb-6 rounded-lg bg-warning-bg px-4 py-3 text-sm leading-relaxed text-ink">{t("scanOff")}</p>}
        <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-[linear-gradient(180deg,var(--border-strong),var(--accent-emerald))]">
          {pipeline.map((s, i) => (
            <li key={s.key} className="relative flex gap-5">
              <span className={`relative z-10 grid size-14 shrink-0 place-items-center rounded-full border bg-surface ${i === pipeline.length - 1 ? "border-emerald text-emerald shadow-[0_0_24px_-6px_var(--accent-emerald)]" : "border-line-strong text-ink-2"}`}>
                <s.icon className="size-5" aria-hidden />
              </span>
              <div className="flex-1 rounded-lg elev-1 p-4">
                <p className="font-medium text-ink">
                  <span className="text-ink-muted tabular">{i + 1}.</span> {t(`steps.${s.key}.title`)}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{t(`steps.${s.key}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>

        <section id="guidelines" className="mt-16 scroll-mt-24">
          <h2 className="font-display text-2xl font-semibold text-ink">{t("neverTitle")}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {never.map((r) => (
              <li key={r} className="flex items-center gap-3 rounded-md border border-line px-3 py-2.5 text-sm text-ink">
                <Ban className="size-4 shrink-0 text-ruby" aria-hidden /> {r}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-2">{t("neverNote")}</p>
        </section>

        <section id="report" className="mt-16 grid scroll-mt-24 gap-4 sm:grid-cols-2">
          <div className="rounded-xl elev-2 p-6">
            <Flag className="size-5 text-ruby" aria-hidden />
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">{t("reportTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{t("reportBody")}</p>
          </div>
          <div className="rounded-xl elev-2 p-6">
            <Eye className="size-5 text-primary" aria-hidden />
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">{t("privacyTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{t("privacyBody")}</p>
          </div>
        </section>
      </div>
    </>
  );
}
