"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useLabels } from "@/i18n/labels";
import type { TrustLevel } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { markAllReadAction } from "./actions";
import type { Note } from "./queries";

/** Notification texts live in messages "notifications.types.<type>"; data fills the blanks. */
export function NotificationList({ notes }: { notes: Note[] }) {
  const t = useTranslations("notifications");
  const L = useLabels();
  const router = useRouter();
  const [pending, start] = useTransition();
  const unread = notes.some((n) => !n.read);

  const text = (n: Note) => {
    const values = Object.fromEntries(Object.entries(n.data).map(([k, v]) => [k, v ?? ""]));
    if (n.type === "trust_up" && typeof n.data.level === "string") values.level = L.trust[n.data.level as TrustLevel] ?? n.data.level;
    return t.has(`types.${n.type}`) ? t(`types.${n.type}`, values) : t("generic");
  };

  if (!notes.length) return <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">{t("empty")}</p>;
  return (
    <div className="space-y-4">
      {unread && (
        <Button
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await markAllReadAction();
              router.refresh();
            })
          }
        >
          <CheckCheck className="size-4" aria-hidden /> {t("markAll")}
        </Button>
      )}
      <ul className="divide-y divide-line rounded-xl elev-1">
        {notes.map((n) => {
          const body = (
            <>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm leading-relaxed", n.read ? "text-ink-2" : "font-medium text-ink")}>{text(n)}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{formatDate(n.date.slice(0, 10))}</span>
              </span>
              {!n.read && <span className="sr-only">{t("unread")}</span>}
            </>
          );
          return (
            <li key={n.id}>
              {n.url ? (
                <Link href={n.url} className="flex gap-3 px-5 py-4 transition-colors hover:bg-hover">
                  {body}
                </Link>
              ) : (
                <div className="flex gap-3 px-5 py-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
