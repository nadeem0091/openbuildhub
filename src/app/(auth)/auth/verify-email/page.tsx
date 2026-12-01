import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default async function VerifyEmailPage() {
  const t = await getTranslations("auth.verify");
  return (
    <AuthShell title={t("title")}>
      <div className="flex gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-text">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <div className="space-y-2 text-[15px] leading-relaxed text-ink-2">
          <p>{t("body")}</p>
          <p className="text-sm text-ink-muted">{t("spam")}</p>
        </div>
      </div>
    </AuthShell>
  );
}
