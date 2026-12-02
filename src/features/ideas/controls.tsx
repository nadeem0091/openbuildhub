"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowUp, Check, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { addCommentAction, cancelIdeaAction, deleteCommentAction, linkSoftwareAction, postUpdateAction, selectBuilderAction, sendProposalAction, toggleVoteAction, withdrawProposalAction } from "./actions";

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-primary-border focus:shadow-[0_0_0_4px_var(--primary-soft)]";
const labelCls = "block text-sm font-medium text-ink";

/** Shared: run a server action, show its error, refresh the page on success. */
function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) return setError(res.error ?? null);
      after?.();
      router.refresh();
    });
  return { pending, error, run };
}
const Err = ({ error }: { error: string | null }) => (error ? <p className="text-[13px] text-error" role="alert">{error}</p> : null);
const Spin = ({ on }: { on: boolean }) => (on ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null);

export function VoteButton({ ideaId, votes, voted, signedIn, own, slug }: { ideaId: string; votes: number; voted: boolean; signedIn: boolean; own: boolean; slug: string }) {
  const t = useTranslations("ideaActions");
  const [state, setState] = useState({ votes, voted });
  const { pending, error, run } = useRun();
  if (!signedIn) {
    return (
      <Link href={`/login?next=/ideas/${slug}`} className="text-xs text-primary-text hover:underline">
        {t("signInToVote")}
      </Link>
    );
  }
  if (own) return <p className="text-xs text-ink-muted">{t("ownIdeaNote")}</p>;
  return (
    <div className="space-y-1">
      <Button
        variant={state.voted ? "primary" : "secondary"}
        size="sm"
        aria-pressed={state.voted}
        disabled={pending}
        onClick={() =>
          run(async () => {
            const res = await toggleVoteAction(ideaId);
            if (res.ok) setState(res.data);
            return res;
          })
        }
      >
        <ArrowUp className="size-4" aria-hidden /> {state.voted ? t("voted") : t("vote")}
      </Button>
      <Err error={error} />
    </div>
  );
}

export function ProposalForm({ ideaId, existing }: { ideaId: string; existing: { approach: string; stack: string; estimate: string; pastWorkUrl: string } | null }) {
  const t = useTranslations("ideaActions");
  const [d, setD] = useState(existing ?? { approach: "", stack: "", estimate: "", pastWorkUrl: "" });
  const [done, setDone] = useState(false);
  const { pending, error, run } = useRun();
  return (
    <form
      className="space-y-4 rounded-lg elev-1 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => sendProposalAction({ ideaId, ...d }), () => setDone(true));
      }}
    >
      <h3 className="font-medium text-ink">{existing ? t("editProposal") : t("yourProposal")}</h3>
      <div>
        <label htmlFor="approach" className={labelCls}>{t("approach")}</label>
        <textarea id="approach" rows={3} maxLength={2000} value={d.approach} onChange={(e) => setD({ ...d, approach: e.target.value })} className={cn(field, "mt-1.5")} placeholder={t("approachPlaceholder")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="stack" className={labelCls}>{t("stack")}</label>
          <input id="stack" maxLength={120} value={d.stack} onChange={(e) => setD({ ...d, stack: e.target.value })} className={cn(field, "mt-1.5")} placeholder={t("stackPlaceholder")} />
        </div>
        <div>
          <label htmlFor="estimate" className={labelCls}>{t("estimate")}</label>
          <input id="estimate" maxLength={60} value={d.estimate} onChange={(e) => setD({ ...d, estimate: e.target.value })} className={cn(field, "mt-1.5")} placeholder={t("estimatePlaceholder")} />
        </div>
      </div>
      <div>
        <label htmlFor="past" className={labelCls}>{t("pastWork")}</label>
        <input id="past" type="url" maxLength={300} value={d.pastWorkUrl} onChange={(e) => setD({ ...d, pastWorkUrl: e.target.value })} className={cn(field, "mt-1.5")} placeholder="https://github.com/you" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Spin on={pending} /> {existing ? t("saveProposal") : t("sendProposal")}
        </Button>
        {done && !error && <span className="text-[13px] text-emerald" role="status">{t("proposalSent")}</span>}
        <Err error={error} />
      </div>
    </form>
  );
}

export function WithdrawProposal({ proposalId }: { proposalId: string }) {
  const t = useTranslations("ideaActions");
  const { pending, error, run } = useRun();
  return (
    <span className="inline-flex items-center gap-2">
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => withdrawProposalAction(proposalId))}>
        {t("withdraw")}
      </Button>
      <Err error={error} />
    </span>
  );
}

/** The idea owner chooses a builder, after reading the ownership note once more. */
export function ChooseBuilder({ proposalId, name }: { proposalId: string; name: string }) {
  const t = useTranslations("ideaActions");
  const [confirm, setConfirm] = useState(false);
  const { pending, error, run } = useRun();
  if (!confirm) {
    return (
      <Button size="sm" variant="secondary" onClick={() => setConfirm(true)}>
        <Check className="size-4" aria-hidden /> {t("choose", { name })}
      </Button>
    );
  }
  return (
    <div className="mt-3 space-y-3 rounded-md border border-secondary-border bg-secondary-subtle p-3 text-sm">
      <p className="text-ink-2">{t("chooseNote")}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run(() => selectBuilderAction(proposalId))}>
          <Spin on={pending} /> {t("chooseConfirm", { name })}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
          {t("cancel")}
        </Button>
      </div>
      <Err error={error} />
    </div>
  );
}

export function UpdateForm({ ideaId, lastProgress }: { ideaId: string; lastProgress: number }) {
  const t = useTranslations("ideaActions");
  const [d, setD] = useState({ body: "", progress: lastProgress, betaUrl: "" });
  const { pending, error, run } = useRun();
  return (
    <form
      className="space-y-4 rounded-lg elev-1 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => postUpdateAction({ ideaId, ...d }), () => setD({ body: "", progress: d.progress, betaUrl: "" }));
      }}
    >
      <h3 className="font-medium text-ink">{t("postUpdate")}</h3>
      <div>
        <label htmlFor="update-body" className={labelCls}>{t("whatChanged")}</label>
        <textarea id="update-body" rows={3} maxLength={2000} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} className={cn(field, "mt-1.5")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="progress" className={labelCls}>{t("progress", { n: d.progress })}</label>
          <input id="progress" type="range" min={0} max={100} step={5} value={d.progress} onChange={(e) => setD({ ...d, progress: Number(e.target.value) })} className="mt-3 w-full accent-[var(--primary)]" />
        </div>
        <div>
          <label htmlFor="beta" className={labelCls}>{t("betaLink")}</label>
          <input id="beta" type="url" maxLength={300} value={d.betaUrl} onChange={(e) => setD({ ...d, betaUrl: e.target.value })} className={cn(field, "mt-1.5")} placeholder="https://" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Spin on={pending} /> {t("postUpdateButton")}
        </Button>
        <Err error={error} />
      </div>
    </form>
  );
}

/** Pick one of your published software: completes the idea (builder) or adds an alternative (anyone). */
export function LinkSoftware({ ideaId, products, as }: { ideaId: string; products: { id: string; title: string }[]; as: "complete" | "solution" }) {
  const t = useTranslations("ideaActions");
  const [pick, setPick] = useState(products[0]?.id ?? "");
  const { pending, error, run } = useRun();
  const id = `link-${as}`;
  return (
    <div className="space-y-3 rounded-lg border border-line p-4">
      <label htmlFor={id} className={labelCls}>{as === "complete" ? t("completeTitle") : t("solutionTitle")}</label>
      <p className="text-[13px] text-ink-muted">{as === "complete" ? t("completeHint") : t("solutionHint")}</p>
      {products.length ? (
        <div className="flex flex-wrap gap-2">
          <select id={id} value={pick} onChange={(e) => setPick(e.target.value)} className={cn(field, "w-auto min-w-48")}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <Button size="sm" disabled={pending || !pick} onClick={() => run(() => linkSoftwareAction(ideaId, pick, as))}>
            <Spin on={pending} /> {as === "complete" ? t("completeButton") : t("solutionButton")}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-ink-2">
          {t("publishFirstNote")}{" "}
          <Link href="/publish" className="font-medium text-primary-text hover:underline">{t("publishLink")}</Link>
        </p>
      )}
      <Err error={error} />
    </div>
  );
}

export function CancelIdea({ ideaId }: { ideaId: string }) {
  const t = useTranslations("ideaActions");
  const [confirm, setConfirm] = useState(false);
  const { pending, error, run } = useRun();
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      {confirm ? (
        <>
          <span className="text-ink-2">{t("cancelSure")}</span>
          <Button size="sm" variant="ghost" className="text-error" disabled={pending} onClick={() => run(() => cancelIdeaAction(ideaId))}>{t("cancelYes")}</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>{t("cancel")}</Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>{t("cancelIdea")}</Button>
      )}
      <Err error={error} />
    </span>
  );
}

export function CommentForm({ ideaId }: { ideaId: string }) {
  const t = useTranslations("ideaActions");
  const [body, setBody] = useState("");
  const { pending, error, run } = useRun();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addCommentAction({ ideaId, body }), () => setBody(""));
      }}
    >
      <label htmlFor="comment" className="sr-only">{t("comment")}</label>
      <textarea id="comment" rows={2} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} className={field} placeholder={t("commentPlaceholder")} />
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending || body.trim().length < 2}>
          <Spin on={pending} /> {t("postComment")}
        </Button>
        <Err error={error} />
      </div>
    </form>
  );
}

export function DeleteComment({ commentId }: { commentId: string }) {
  const t = useTranslations("ideaActions");
  const { pending, run } = useRun();
  return (
    <button type="button" disabled={pending} onClick={() => run(() => deleteCommentAction(commentId))} className="rounded p-1 text-ink-muted hover:text-error" aria-label={t("deleteComment")}>
      <Trash2 className="size-3.5" aria-hidden />
    </button>
  );
}
