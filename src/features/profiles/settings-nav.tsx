"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function SettingsNav() {
  const t = useTranslations("settings");
  const pathname = usePathname();
  const items = [
    { href: "/settings/profile", label: t("profileTab") },
    { href: "/settings/account", label: t("accountTab") },
  ];
  return (
    <nav aria-label={t("title")} className="flex gap-1 border-b border-line">
      {items.map((i) => {
        const on = pathname === i.href;
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("relative px-3 pb-3 pt-1 text-sm transition-colors", on ? "text-ink" : "text-ink-muted hover:text-ink-2")}>
            {i.label}
            {on && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}
