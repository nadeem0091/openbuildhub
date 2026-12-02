import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLabels } from "@/i18n/labels-server";
import type { TrustLevel } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { getMyKarma } from "./queries";

const ORDER: TrustLevel[] = ["new", "contributor", "trusted", "verified"];
type Req = { karma?: number; min_account_days?: number };

/** Whole days since the account was made (this card is rendered per request). */
function accountAgeDays(created: string) {
  return Math.floor((Date.now() - new Date(created).getTime()) / 86400000);
}

/**
 * "Your trust level": what you can do now and what the next level needs.
 * Every number is read from platform_settings, so admins change them in one place.
 */
export async function TrustCard() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return null;
  const [{ data: me }, { data: settings }, history, t, L] = await Promise.all([
    supabase.from("profiles").select("karma, trust_level, created_at").eq("id", uid).single(),
    supabase.from("platform_settings").select("key, value").in("key", ["limits.uploads_per_day", "limits.ideas_per_day", "trust.contributor", "trust.trusted"]),
    getMyKarma(8),
    getTranslations("trust"),
    getLabels(),
  ]);
  if (!me) return null;
  const s = Object.fromEntries((settings ?? []).map((x) => [x.key, x.value])) as Record<string, Record<string, number>>;
  const level = me.trust_level as TrustLevel;
  const next = level === "new" ? "contributor" : level === "contributor" ? "trusted" : null;
  const need: Req = next ? (s[`trust.${next}`] ?? {}) : {};
  const ageDays = accountAgeDays(me.created_at);
  const pct = next && need.karma ? Math.min(100, Math.round((Math.max(0, me.karma) / need.karma) * 100)) : 100;

  return (
    <section aria-labelledby="trust-h" className="rounded-xl elev-1 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <ShieldCheck className="size-5 text-primary" aria-hidden />
        <h2 id="trust-h" className="flex-1 font-medium text-ink">
          {t("title", { level: L.trust[level] })}
        </h2>
        <span className="text-sm text-ink-2 tabular">{t("karma", { karma: me.karma })}</span>
      </div>

      <ol className="mt-4 flex gap-1.5" aria-label={t("levels")}>
        {ORDER.map((l, i) => (
          <li key={l} className="flex-1">
            <span className={`block h-1.5 rounded-full ${ORDER.indexOf(level) >= i ? "bg-primary" : "bg-surface-muted"}`} />
            <span className={`mt-1.5 block text-[11px] ${l === level ? "font-medium text-ink" : "text-ink-muted"}`}>{L.trust[l]}</span>
          </li>
        ))}
      </ol>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t("canDo")}</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-2">
            <li>{t("uploads", { n: s["limits.uploads_per_day"]?.[level] ?? 0 })}</li>
            <li>{t("ideas", { n: s["limits.ideas_per_day"]?.[level] ?? 0 })}</li>
            <li>{t(`review.${level}`)}</li>
          </ul>
        </div>
        <div>
          {next ? (
            <>
              <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t("nextLevel", { level: L.trust[next] })}</h3>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted" role="meter" aria-valuemin={0} aria-valuemax={need.karma ?? 0} aria-valuenow={Math.max(0, me.karma)} aria-label={t("progress")}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
              </div>
              <ul className="mt-2 space-y-1 text-sm text-ink-2">
                <li>{t("needKarma", { have: me.karma, need: need.karma ?? 0 })}</li>
                <li>{t("needDays", { have: ageDays, need: need.min_account_days ?? 0 })}</li>
                {next === "contributor" && <li>{t("needEmail")}</li>}
                {next === "trusted" && <li>{t("needClean")}</li>}
              </ul>
            </>
          ) : (
            <p className="text-sm text-ink-2">{t(level === "verified" ? "topVerified" : "topTrusted")}</p>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wide text-ink-muted">{t("history")}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {history.map((k, i) => (
              <li key={`${k.reason}-${i}`} className="flex items-center gap-3">
                <span className={`w-12 text-right font-medium tabular ${k.amount > 0 ? "text-emerald" : "text-error"}`}>{k.amount > 0 ? `+${k.amount}` : k.amount}</span>
                <span className="flex-1 text-ink-2">{t.has(`reasons.${k.reason}`) ? t(`reasons.${k.reason}`) : k.reason}</span>
                <span className="text-xs text-ink-muted">{formatDate(k.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
