"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { updateSettingAction } from "./actions";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
const field = "rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-primary-border";

/** Edits one platform setting, keeping its shape (the database refuses anything else). */
export function SettingEditor({ settingKey, value, notConnected }: { settingKey: string; value: Json; notConnected: boolean }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const [draft, setDraft] = useState<Json>(value);
  const [version, setVersion] = useState(0); // remounts the inputs after "Undo"
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const changed = JSON.stringify(draft) !== JSON.stringify(value);
  const id = settingKey.replace(/\W/g, "-");

  return (
    <div className="space-y-3">
      <Value key={version} value={draft} onChange={setDraft} path={id} name={settingKey} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          disabled={!changed || pending}
          onClick={() =>
            start(async () => {
              setMsg(null);
              const res = await updateSettingAction(settingKey, draft);
              setMsg(res.ok ? { ok: true, text: t("saved") } : { ok: false, text: res.error });
              if (res.ok) router.refresh();
            })
          }
        >
          {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />} {t("save")}
        </Button>
        {changed && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft(value);
              setVersion((v) => v + 1);
            }}
          >
            {t("undo")}
          </Button>
        )}
        {notConnected && <span className="text-xs text-copper">{t("notConnected")}</span>}
        {msg && (
          <span className={cn("text-[13px]", msg.ok ? "text-emerald" : "text-error")} role={msg.ok ? "status" : "alert"}>
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}

function Value({ value, onChange, path, name, labelled = false }: { value: Json; onChange: (v: Json) => void; path: string; name: string; labelled?: boolean }) {
  // inside a group the visible <label> names the input; on its own, aria-label does
  const aria = labelled ? undefined : name;
  const t = useTranslations("admin");
  const label = (k: string) => (t.has(`keys.${k}`) ? t(`keys.${k}`) : k.replace(/_/g, " "));

  if (typeof value === "number") {
    return <input id={path} type="number" aria-label={aria} value={Number.isFinite(value) ? value : 0} step="any" onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} className={cn(field, "w-32 tabular")} />;
  }
  if (typeof value === "boolean") {
    return (
      <label className="inline-flex items-center gap-2 text-sm text-ink">
        <input id={path} type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--primary)]" /> {value ? t("on") : t("off")}
      </label>
    );
  }
  if (typeof value === "string") {
    return <input id={path} aria-label={aria} value={value} onChange={(e) => onChange(e.target.value)} className={cn(field, "w-64")} />;
  }
  if (Array.isArray(value)) {
    return (
      <div>
        <input
          id={path}
          aria-label={aria}
          defaultValue={value.join(", ")}
          onChange={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
          className={cn(field, "w-full max-w-xl font-mono text-[13px]")}
        />
        <p className="mt-1 text-xs text-ink-muted">{t("commaList")}</p>
      </div>
    );
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, Json>;
    return (
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,180px)_1fr]">
        {Object.keys(obj).map((k) => (
          <div key={k} className="contents">
            <dt className="self-center text-sm text-ink-2">
              <label htmlFor={`${path}-${k}`}>{label(k)}</label>
            </dt>
            <dd>
              <Value value={obj[k]} path={`${path}-${k}`} name={`${name} ${label(k)}`} labelled onChange={(v) => onChange({ ...obj, [k]: v })} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return <span className="text-sm text-ink-muted">—</span>;
}
