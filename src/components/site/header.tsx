"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Compass, Hammer, Lightbulb, Plus, Search, Users } from "lucide-react";
import { Logo, LogoMark } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { SearchDialog } from "@/components/search/search-dialog";
import { buttonClass } from "@/components/ui/primitives";
import type { SearchIndex } from "@/lib/data";
import { cn } from "@/lib/utils";

const nav: { href: string; key: "explore" | "ideas" | "building" | "makers"; match: (p: string) => boolean }[] = [
  { href: "/explore", key: "explore", match: (p: string) => p.startsWith("/explore") || p.startsWith("/products") },
  { href: "/ideas", key: "ideas", match: (p: string) => p === "/ideas" || (p.startsWith("/ideas/") && !p.startsWith("/ideas/building")) },
  { href: "/ideas/building", key: "building", match: (p: string) => p.startsWith("/ideas/building") },
  { href: "/makers", key: "makers", match: (p: string) => p.startsWith("/makers") },
];

export function SiteHeader({ index, account }: { index: SearchIndex; account: ReactNode }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("skip")}
      </a>
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
        <div
          className={cn(
            "mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-[16px] pl-3 pr-2 transition-[background-color,box-shadow,border-color] duration-300",
            scrolled ? "glass-strong" : "border border-transparent",
          )}
        >
          <Link href="/" className="mr-2 shrink-0 rounded-lg" aria-label={t("home")}>
            <Logo className="hidden sm:inline-flex" gradientId="obh-g-full" />
            <LogoMark className="sm:hidden" gradientId="obh-g-mark" />
          </Link>

          <nav aria-label={t("main")} className="hidden items-center md:flex">
            {nav.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative rounded-[10px] px-3 py-2 text-sm transition-colors", active ? "text-ink" : "text-ink-2 hover:text-ink")}
                >
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-[10px] bg-nav-active" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className="relative">{t(item.key)}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="ml-auto flex h-9 items-center gap-2 whitespace-nowrap rounded-[10px] border border-line bg-surface-muted px-3 text-sm text-ink-muted transition-colors hover:border-line-strong hover:text-ink-2 lg:w-60"
            aria-label={t("searchLabel")}
          >
            <Search className="size-4" aria-hidden />
            <span className="hidden lg:inline">{t("search")}</span>
            <kbd className="ml-auto hidden rounded border border-line px-1.5 text-[11px] lg:inline">Ctrl K</kbd>
          </button>
          <ThemeToggle />
          <Link href="/ideas/new" className={buttonClass("ghost", "md", "hidden text-copper hover:text-copper md:inline-flex")}>
            <Lightbulb className="size-4" aria-hidden /> {t("shareIdea")}
          </Link>
          <Link href="/publish" className={buttonClass("primary", "md", "hidden md:inline-flex")}>
            {t("publish")}
          </Link>
          {account}
        </div>
      </header>

      {/* Mobile: thumb-reach tab bar */}
      <nav aria-label={t("main")} className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-[18px] glass-strong px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:hidden">
        {[
          { href: "/explore", label: t("explore"), icon: Compass, m: nav[0].match },
          { href: "/ideas", label: t("ideas"), icon: Lightbulb, m: nav[1].match },
          { href: "/publish", label: t("publish"), icon: Plus, m: (p: string) => p.startsWith("/publish"), primary: true },
          { href: "/ideas/building", label: t("buildingShort"), icon: Hammer, m: nav[2].match },
          { href: "/makers", label: t("makers"), icon: Users, m: nav[3].match },
        ].map(({ href, label, icon: Icon, m, primary }) => {
          const active = m(pathname);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 rounded-[14px] py-1.5 text-[11px]", active ? "text-ink" : "text-ink-muted")}>
              <span className={cn("grid h-7 w-11 place-items-center rounded-full transition-colors", primary ? "bg-primary text-on-accent" : active && "bg-nav-active")}>
                <Icon className="size-[18px]" aria-hidden />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>

      <SearchDialog index={index} open={open} onOpenChange={setOpen} />
    </>
  );
}
