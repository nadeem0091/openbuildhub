import { useTranslations } from "next-intl";
import { CircleAlert, CircleCheck, CircleDashed, CircleX, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScanRow = { scanner: string; verdict: string; details: Record<string, unknown> };

const ICON = { clean: CircleCheck, suspicious: CircleAlert, malicious: ShieldAlert, error: CircleX, skipped: CircleDashed } as const;
const TONE = { clean: "text-emerald", suspicious: "text-copper", malicious: "text-error", error: "text-copper", skipped: "text-ink-muted" } as const;
// scanner names from the worker → message keys (keys can't hold "-")
const KEY: Record<string, string> = { "file-type": "fileType", "apk-signature": "apkSignature" };

/** One line per check the scanner ran, in plain words. Used by moderators and on public software pages. */
export function ScanResults({ rows, showDetails = false }: { rows: ScanRow[]; showDetails?: boolean }) {
  const t = useTranslations("scan");
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r, i) => {
        const v = (r.verdict in ICON ? r.verdict : "error") as keyof typeof ICON;
        const Icon = ICON[v];
        const reasons = [r.details.reason, ...((r.details.reasons as unknown[]) ?? [])].filter((x): x is string => typeof x === "string");
        const name = KEY[r.scanner] ?? r.scanner;
        return (
          <li key={`${r.scanner}-${i}`} className="flex flex-wrap items-baseline gap-x-2">
            <Icon className={cn("size-3.5 shrink-0 translate-y-0.5", TONE[v])} aria-hidden />
            <span className="text-ink">{t.has(`scanners.${name}`) ? t(`scanners.${name}`) : r.scanner}</span>
            <span className={cn("text-xs font-medium", TONE[v])}>{t(`verdict.${v}`)}</span>
            {showDetails && reasons.length > 0 && (
              <span className="basis-full pl-5 text-xs text-ink-muted">{reasons.map((x) => (t.has(`reasons.${x}`) ? t(`reasons.${x}`) : x)).join(" · ")}</span>
            )}
            {showDetails && typeof r.details.signature === "string" && <span className="basis-full pl-5 font-mono text-xs text-error">{r.details.signature}</span>}
            {showDetails && Array.isArray(r.details.programs) && (
              <span className="basis-full truncate pl-5 font-mono text-xs text-ink-muted">{(r.details.programs as string[]).join(", ")}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
