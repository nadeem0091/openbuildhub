import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";
import { SignUpForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  const t = await getTranslations("auth");
  return (
    <AuthShell
      title={t("signup.title")}
      intro={t("signup.intro")}
      footer={
        <>
          {t("signup.haveAccount")}{" "}
          <Link href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
            {t("signIn")}
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
