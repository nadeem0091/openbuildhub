import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/site/logo";
import { BuildLine } from "@/components/build-line";
import { isSupabaseConfigured } from "@/lib/env";

/** Shared frame for sign-in pages: the form on a lit glass card over the build line. */
export async function AuthShell({ title, intro, children, footer }: { title: string; intro?: string; children: ReactNode; footer?: ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <div className="ambient relative -mt-[72px] min-h-[calc(100dvh-0px)] px-4 pb-16 pt-[104px]">
      <div className="grid-floor pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="relative mx-auto w-full max-w-md">
        <div className="rounded-xl glass-strong lit-border p-6 sm:p-8">
          <LogoMark gradientId="obh-g-auth" className="size-10" />
          <h1 className="mt-5 font-display text-3xl font-semibold tracking-[-0.025em] text-ink">{title}</h1>
          {intro && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{intro}</p>}
          {!isSupabaseConfigured && (
            <p className="mt-5 flex gap-2 rounded-md bg-info-bg px-3.5 py-3 text-sm leading-relaxed text-info">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {t("notConfigured")}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-ink-2">{footer}</div>}
        <BuildLine status="in_progress" size="sm" showLabels={false} className="mx-auto mt-10 max-w-xs opacity-60" />
      </div>
    </div>
  );
}
