"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutDashboard, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { signOutAction } from "@/features/auth/actions";

const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm text-ink-2 transition-colors hover:bg-hover hover:text-ink focus-visible:bg-hover";

/** The round initials button in the header: your pages, Admin (moderators and admins only) and Sign out. */
export function AccountMenu({ name, username, initials, isModerator }: { name: string; username: string; initials: string; isModerator: boolean }) {
  const t = useTranslations("site");
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null); // the page it was opened on: moving to another page closes it
  const open = openOn === path;
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpenOn(null);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const close = () => setOpenOn(null);
  return (
    <div ref={root} className="relative ml-1">
      <button ref={button} type="button" aria-expanded={open} aria-controls="account-menu" aria-label={t("accountMenu", { name })} title={name} onClick={() => setOpenOn(open ? null : path)} className="block rounded-full">
        <span className="grid size-9 place-items-center rounded-full bg-[linear-gradient(150deg,var(--primary),var(--primary-active))] text-xs font-semibold text-on-accent ring-2 ring-bg">{initials}</span>
      </button>
      {open && (
        <div id="account-menu" className="absolute right-0 top-full z-50 mt-3 w-60 rounded-xl border border-line-strong bg-surface p-2 shadow-xl">
          <p className="truncate px-3 pb-2 pt-1 text-sm font-medium text-ink">{name}</p>
          <nav aria-label={t("accountNav")} className="border-t border-line pt-2">
            <Link href="/dashboard" onClick={close} className={item}><LayoutDashboard className="size-4" aria-hidden /> {t("menuDashboard")}</Link>
            <Link href={`/makers/${username}`} onClick={close} className={item}><UserRound className="size-4" aria-hidden /> {t("menuProfile")}</Link>
            <Link href="/settings/profile" onClick={close} className={item}><Settings className="size-4" aria-hidden /> {t("menuSettings")}</Link>
            {isModerator && <Link href="/admin" onClick={close} className={item}><ShieldCheck className="size-4" aria-hidden /> {t("menuAdmin")}</Link>}
          </nav>
          <form action={signOutAction} className="mt-2 border-t border-line pt-2">
            <button type="submit" className={item}><LogOut className="size-4" aria-hidden /> {t("signOut")}</button>
          </form>
        </div>
      )}
    </div>
  );
}
