import Link from "next/link";
import { CircleCheck, FlaskConical, Hammer, Lightbulb, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { stations } from "@/lib/labels";
import { useLabels } from "@/i18n/labels";
import { cn } from "@/lib/utils";

const meta = [
  { icon: Lightbulb, color: "var(--accent-copper)", stage: "open" },
  { icon: Users, color: "var(--secondary)", stage: "proposals" },
  { icon: Hammer, color: "var(--secondary)", stage: "building" },
  { icon: FlaskConical, color: "var(--primary)", stage: "beta" },
  { icon: CircleCheck, color: "var(--accent-emerald)", stage: "built" },
];

/** The Idea Board's top navigation: the build line as five clickable stations with live counts. */
export function Pipeline({ counts, active }: { counts: number[]; active?: string }) {
  const t = useTranslations("ideas");
  const L = useLabels();
  return (
    <nav aria-label={t("stagesNav")} className="relative mt-8">
      <div aria-hidden className="absolute left-[10%] right-[10%] top-[27px] hidden h-[2px] bg-[linear-gradient(90deg,var(--accent-copper),var(--secondary)_40%,var(--primary)_75%,var(--accent-emerald))] opacity-50 sm:block" />
      <ol className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
        {stations.map((s, i) => {
          const m = meta[i];
          const on = active === m.stage;
          return (
            <li key={s.key} className="shrink-0">
              <Link
                href={on ? "/ideas" : `/ideas?stage=${m.stage}`}
                aria-current={on ? "page" : undefined}
                className={cn("group flex flex-col items-center gap-2 rounded-lg px-4 py-2 text-center transition-colors sm:px-2", on ? "bg-nav-active" : "hover:bg-hover")}
              >
                <span
                  className="relative grid size-14 place-items-center rounded-full border bg-surface transition-[box-shadow,transform] duration-200 group-hover:-translate-y-0.5"
                  style={{ borderColor: m.color, color: m.color, boxShadow: on ? `0 0 0 4px color-mix(in oklab, ${m.color} 20%, transparent), 0 0 24px -4px ${m.color}` : undefined }}
                >
                  <m.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-ink">{L.station[s.key]}</span>
                <span className="-mt-1.5 text-xs text-ink-muted tabular">{t("stageCount", { count: counts[i] })}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
