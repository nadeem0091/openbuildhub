import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";
import { ForgotForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ForgotPage(props: PageProps<"/forgot-password">) {
  const t = await getTranslations("auth");
  return (
    <AuthShell
      title={t("forgot.title")}
      intro={t("forgot.intro")}
      footer={
        <Link href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
          {t("signIn")}
        </Link>
      }
    >
      <Suspense fallback={<div className="h-[260px]" />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/forgot-password">["searchParams"] }) {
  return <ForgotForm expired={(await searchParams).error === "expired"} />;
}
