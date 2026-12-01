import { Lightbulb } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/primitives";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-7xl font-semibold tracking-[-0.04em] text-ink-muted">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 text-ink-2">{t("body")}</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink href="/explore">{t("explore")}</ButtonLink>
        <ButtonLink href="/ideas/new" variant="secondary">
          <Lightbulb className="size-4 text-copper" aria-hidden /> {t("ask")}
        </ButtonLink>
      </div>
    </div>
  );
}
