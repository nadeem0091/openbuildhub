import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "@/features/auth/auth-shell";
import { SignInForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage(props: PageProps<"/login">) {
  const t = await getTranslations("auth");
  return (
    <AuthShell
      title={t("login.title")}
      intro={t("login.intro")}
      footer={
        <>
          {t("login.noAccount")}{" "}
          <Link href="/signup" className="font-medium text-primary-text underline-offset-4 hover:underline">
            {t("login.createAccount")}
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-[420px]" />}>
        <FormFromParams searchParams={props.searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function FormFromParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return <SignInForm next={next} linkError={sp.error === "link"} />;
}
