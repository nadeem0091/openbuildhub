import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import { stations, statusStation } from "@/lib/labels";
import type { IdeaStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The build line — OpenBuild Hub's signature element.
 * Five stations from Idea to Released. Colour follows meaning:
 * copper = idea, purple = collaboration/building, blue = beta, emerald = released.
 */
const stationColor = ["var(--accent-copper)", "var(--secondary)", "var(--secondary)", "var(--primary)", "var(--accent-emerald)"];

export function BuildLine({ status, size = "md", showLabels = true, className }: { status: IdeaStatus; size?: "sm" | "md" | "lg"; showLabels?: boolean; className?: string }) {
  const at = statusStation[status];
  const done = status === "completed";
  const pct = (at / (stations.length - 1)) * 100;
  const dot = size === "lg" ? 28 : size === "md" ? 14 : 8;
  const L = useLabels();
  const t = useTranslations("labels");

  return (
    <div className={cn("w-full", className)} role="img" aria-label={t("stationAria", { n: at + 1, label: L.station[stations[at].key] })}>
      <div className="relative" style={{ height: dot }}>
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-line" style={{ left: dot / 2, right: dot / 2 }} />
        {/* lit portion */}
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full"
          style={{
            left: dot / 2,
            width: `calc((100% - ${dot}px) * ${pct / 100})`,
            background: `linear-gradient(90deg, var(--accent-copper), var(--secondary) 45%, var(--primary) 75%, var(--accent-emerald))`,
            backgroundSize: `${pct ? (100 / pct) * 100 : 100}% 100%`,
            boxShadow: size === "sm" ? undefined : "0 0 12px var(--primary-glow)",
          }}
        />
        <ol className="absolute inset-0 flex items-center justify-between">
          {stations.map((s, i) => {
            const reached = i <= at;
            const current = i === at && !done;
            return (
              <li key={s.key} className="relative grid place-items-center" style={{ width: dot, height: dot }}>
                <span
                  className={cn("grid place-items-center rounded-full border transition-colors", !reached && "border-line-strong bg-bg")}
                  style={{
                    width: dot,
                    height: dot,
                    ...(reached
                      ? {
                          background: stationColor[i],
                          borderColor: stationColor[i],
                          boxShadow: current && size !== "sm" ? `0 0 0 4px color-mix(in oklab, ${stationColor[i]} 22%, transparent), 0 0 18px ${stationColor[i]}` : undefined,
                        }
                      : {}),
                  }}
                >
                  {size === "lg" && reached && !current && <Check className="size-3.5 text-bg" strokeWidth={3} aria-hidden />}
                  {current && size !== "sm" && <span className="live-dot size-1/3 rounded-full bg-bg" />}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {showLabels && (
        <ol className="mt-2 flex justify-between text-[11px] font-medium text-ink-muted sm:text-xs">
          {stations.map((s, i) => (
            <li key={s.key} className={cn("w-0 flex-1 text-center first:text-left last:text-right", i === at && "text-ink", i > at && "opacity-70")}>
              {L.station[s.key]}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
