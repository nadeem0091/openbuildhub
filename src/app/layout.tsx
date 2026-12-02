import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import { Providers } from "@/components/providers";
import { AccountButton, AccountButtonFallback } from "@/components/site/account-button";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { getSearchIndex, USING_DEMO_DATA } from "@/lib/data";
import { getTranslations } from "next-intl/server";
import { env } from "@/lib/env";

// Display: Bricolage Grotesque — characterful optical-size grotesque for headlines.
// Body: Instrument Sans — calm, legible UI text. Mono only for hashes and versions.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display-face", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap", weight: ["400", "500"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t("title"), template: t("titleTemplate") },
    description: t("description"),
    openGraph: { siteName: "OpenBuild Hub", type: "website", locale: "en" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
    { media: "(prefers-color-scheme: light)", color: "#f4f6f7" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const index = await getSearchIndex();
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${code.variable} antialiased`}>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
        <Providers>
          <SiteHeader
            index={index}
            account={
              <Suspense fallback={<AccountButtonFallback />}>
                <AccountButton />
              </Suspense>
            }
          />
          <main id="main">{children}</main>
          <SiteFooter demo={USING_DEMO_DATA} />
        </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
