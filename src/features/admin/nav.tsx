"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Flag, Gauge, HardDrive, Lightbulb, Scale, ScrollText, Settings2, ShieldCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", key: "overview", icon: Gauge, admin: false },
  { href: "/admin/moderation", key: "moderation", icon: ShieldCheck, admin: false },
  { href: "/admin/reports", key: "reports", icon: Flag, admin: false },
  { href: "/admin/legal", key: "legal", icon: Scale, admin: false },
  { href: "/admin/users", key: "users", icon: Users, admin: false },
  { href: "/admin/ideas", key: "ideas", icon: Lightbulb, admin: false },
  { href: "/admin/storage", key: "storage", icon: HardDrive, admin: false },
  { href: "/admin/settings", key: "settings", icon: Settings2, admin: true },
  { href: "/admin/audit", key: "audit", icon: ScrollText, admin: true },
] as const;

/** Admin menu. Pages check the role themselves; this only hides links you can't use. */
export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const t = useTranslations("admin.nav");
  const path = usePathname();
  return (
    <nav aria-label={t("label")} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ITEMS.filter((i) => isAdmin || !i.admin).map((i) => {
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-primary-soft font-medium text-primary-text" : "text-ink-2 hover:bg-hover hover:text-ink")}
              >
                <i.icon className="size-4 shrink-0" aria-hidden /> {t(i.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
