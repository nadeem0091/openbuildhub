"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/primitives";
import { moderateIdeaAction, setRoleAction, setUserAction } from "./actions";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) return setError(res.error ?? null);
      router.refresh();
    });
  return { pending, error, run };
}

/** Per-person actions. Moderators: suspend. Admins: also verify and give roles. */
export function UserActions({ id, name, suspended, verified, roles, isAdmin, self }: { id: string; name: string; suspended: boolean; verified: boolean; roles: string[]; isAdmin: boolean; self: boolean }) {
  const t = useTranslations("admin");
  const { pending, error, run } = useRun();
  if (self) return <span className="text-xs text-ink-muted">{t("you")}</span>;
  const isMod = roles.includes("moderator");
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Button size="sm" variant="ghost" disabled={pending} className={suspended ? "" : "text-error"} onClick={() => run(() => setUserAction({ id, suspend: !suspended }))} aria-label={t(suspended ? "unsuspendNamed" : "suspendNamed", { name })}>
        {t(suspended ? "unsuspend" : "suspend")}
      </Button>
      {isAdmin && (
        <>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setUserAction({ id, verify: !verified }))} aria-label={t(verified ? "unverifyNamed" : "verifyNamed", { name })}>
            {t(verified ? "unverify" : "verify")}
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setRoleAction(id, "moderator", !isMod))} aria-label={t(isMod ? "removeModNamed" : "makeModNamed", { name })}>
            {t(isMod ? "removeMod" : "makeMod")}
          </Button>
        </>
      )}
      {error && <span className="basis-full text-right text-xs text-error" role="alert">{error}</span>}
    </div>
  );
}

/** Close a duplicate/invalid idea, merge it into another one, or reopen it. */
export function IdeaActions({ id, title, status }: { id: string; title: string; status: string }) {
  const t = useTranslations("admin");
  const [mode, setMode] = useState<null | "close" | "merge">(null);
  const [reason, setReason] = useState("");
  const [into, setInto] = useState("");
  const { pending, error, run } = useRun();
  const closed = status === "closed" || status === "expired";
  if (closed) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => moderateIdeaAction({ id, decision: "reopen" }))} aria-label={t("reopenNamed", { title })}>
          {t("reopen")}
        </Button>
        {error && <span className="text-xs text-error" role="alert">{error}</span>}
      </div>
    );
  }
  if (!mode) {
    return (
      <div className="flex flex-wrap justify-end gap-1.5">
        <Button size="sm" variant="ghost" onClick={() => setMode("close")} aria-label={t("closeNamed", { title })}>{t("closeIdea")}</Button>
        <Button size="sm" variant="ghost" onClick={() => setMode("merge")} aria-label={t("mergeNamed", { title })}>{t("merge")}</Button>
      </div>
    );
  }
  return (
    <form
      className="flex flex-wrap items-center justify-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => moderateIdeaAction({ id, decision: mode, reason, into }));
      }}
    >
      {mode === "merge" && (
        <input value={into} onChange={(e) => setInto(e.target.value)} placeholder={t("mergeInto")} aria-label={t("mergeInto")} className="w-48 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink" />
      )}
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reason")} aria-label={t("reason")} maxLength={300} className="w-48 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink" />
      <Button size="sm" type="submit" disabled={pending || (mode === "merge" && !into.trim())}>{t(mode === "merge" ? "mergeConfirm" : "closeConfirm")}</Button>
      <Button size="sm" variant="ghost" type="button" onClick={() => setMode(null)}>{t("cancel")}</Button>
      {error && <span className="basis-full text-right text-xs text-error" role="alert">{error}</span>}
    </form>
  );
}
