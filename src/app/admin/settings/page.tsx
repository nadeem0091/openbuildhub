import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { Chip } from "@/components/ui/primitives";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { getSettings } from "@/features/admin/queries";
import { SettingEditor } from "@/features/admin/setting-editor";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("settingsTitle") };
}

/** Settings that exist but nothing reads yet: shown honestly, so nobody expects an effect. */
const NOT_CONNECTED = new Set(["features.ai_blueprint", "ideas.auto_select_builder", "ideas.update_interval_days", "limits.versions_kept", "scanning.virustotal_enabled"]);
const GROUPS = ["limits", "trust", "karma", "files", "downloads", "ideas", "reports", "reviews", "products", "scanning", "features"];

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="admin" next="/admin/settings">
        <Body />
      </AdminGate>
    </Suspense>
  );
}

async function Body() {
  const [t, settings] = await Promise.all([getTranslations("admin"), getSettings()]);
  const groups = [...new Set([...GROUPS, ...settings.map((s) => s.key.split(".")[0])])].filter((g) => settings.some((s) => s.key.startsWith(`${g}.`)));
  return (
    <>
      <AdminTitle title={t("settingsTitle")} intro={t("settingsIntro")} />
      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-muted">
              {t.has(`groups.${g}`) ? t(`groups.${g}`) : g}
            </h2>
            <ul className="space-y-3">
              {settings
                .filter((s) => s.key.startsWith(`${g}.`))
                .map((s) => (
                  <li key={s.key} className="rounded-xl elev-1 p-5" data-setting={s.key}>
                    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-medium text-ink">{s.description}</h3>
                      <code className="font-mono text-xs text-ink-muted">{s.key}</code>
                      <Chip tone={s.isPublic ? "neutral" : "violet"}>{s.isPublic ? t("public") : t("private")}</Chip>
                      <span className="text-xs text-ink-muted">{t("updatedOn", { date: formatDate(s.updatedAt) })}</span>
                    </div>
                    <SettingEditor settingKey={s.key} value={s.value as never} notConnected={NOT_CONNECTED.has(s.key)} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
