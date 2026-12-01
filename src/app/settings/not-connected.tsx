import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function NotConnected() {
  const t = await getTranslations("auth");
  return (
    <p className="flex gap-2 rounded-md bg-info-bg px-4 py-3 text-sm leading-relaxed text-info">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {t("notConfigured")}
    </p>
  );
}
