import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";
import { ResetForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

// Reached from the reset email via /auth/callback, which signs the user in for this step.
export default async function ResetPage() {
  const t = await getTranslations("auth");
  return (
    <AuthShell title={t("reset.title")}>
      <ResetForm />
    </AuthShell>
  );
}
