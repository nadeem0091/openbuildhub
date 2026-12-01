"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Bookmark, Loader2, Star, ThumbsUp, UserCheck, UserPlus } from "lucide-react";
import { FormMessage, SubmitButton, inputClass } from "@/components/forms";
import { initialFormState } from "@/features/form-state";
import { cn } from "@/lib/utils";
import { deleteReviewAction, saveReviewAction, toggleBookmarkAction, toggleFollowAction, toggleHelpfulAction } from "./actions";

const pill = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border px-4 text-sm font-medium transition-colors disabled:opacity-60";

/** Optimistic toggle: flips at once, rolls back if the server refuses. */
function useToggle(initial: boolean, action: () => Promise<{ ok: true; on: boolean } | { ok: false; error: string }>) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const before = on;
      setOn(!before);
      setError(null);
      const res = await action();
      if (res.ok) setOn(res.on);
      else {
        setOn(before);
        setError(res.error);
      }
    });
  return { on, error, pending, run };
}

export function BookmarkButton({ productId, initial, signedIn }: { productId: string; initial: boolean; signedIn: boolean }) {
  const t = useTranslations("community");
  const b = useToggle(initial, () => toggleBookmarkAction(productId));
  if (!signedIn)
    return (
      <Link href="/login" className={cn(pill, "border-line bg-surface text-ink-2 hover:text-ink")}>
        <Bookmark className="size-4" aria-hidden /> {t("bookmark")}
      </Link>
    );
  return (
    <div>
      <button type="button" onClick={b.run} disabled={b.pending} aria-pressed={b.on} className={cn(pill, "w-full", b.on ? "border-primary-border bg-primary-soft text-primary-text" : "border-line bg-surface text-ink-2 hover:text-ink")}>
        <Bookmark className={cn("size-4", b.on && "fill-current")} aria-hidden /> {b.on ? t("bookmarked") : t("bookmark")}
      </button>
      {b.error && <p className="mt-1 text-xs text-error">{b.error}</p>}
    </div>
  );
}

export function FollowButton({ username, initial, signedIn, isSelf }: { username: string; initial: boolean; signedIn: boolean; isSelf: boolean }) {
  const t = useTranslations("community");
  const f = useToggle(initial, () => toggleFollowAction(username));
  if (isSelf) return null;
  if (!signedIn)
    return (
      <Link href="/login" className={cn(pill, "border-line bg-surface text-ink-2 hover:text-ink")}>
        <UserPlus className="size-4" aria-hidden /> {t("follow")}
      </Link>
    );
  return (
    <div>
      <button type="button" onClick={f.run} disabled={f.pending} aria-pressed={f.on} className={cn(pill, f.on ? "border-secondary-border bg-secondary-soft text-ink" : "border-line bg-surface text-ink-2 hover:text-ink")}>
        {f.on ? <UserCheck className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />} {f.on ? t("following") : t("follow")}
      </button>
      {f.error && <p className="mt-1 text-xs text-error">{f.error}</p>}
    </div>
  );
}

export function HelpfulButton({ reviewId, count, initial, canVote }: { reviewId: string; count: number; initial: boolean; canVote: boolean }) {
  const t = useTranslations("community");
  const h = useToggle(initial, () => toggleHelpfulAction(reviewId));
  const shown = count + (h.on ? 1 : 0) - (initial ? 1 : 0);
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={h.run} disabled={!canVote || h.pending} aria-pressed={h.on} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors disabled:cursor-default", h.on ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-muted enabled:hover:text-ink")}>
        <ThumbsUp className="size-3" aria-hidden /> {t("helpful", { count: shown })}
      </button>
      {h.error && <span className="text-xs text-error">{h.error}</span>}
    </span>
  );
}

export function ReviewForm({ productId, mine }: { productId: string; mine: { rating: number; body: string } | null }) {
  const t = useTranslations("community");
  const [state, action] = useActionState(saveReviewAction, initialFormState);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [removing, startRemove] = useTransition();
  return (
    <form action={action} className="space-y-3 rounded-lg elev-1 p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <p className="text-sm font-medium text-ink">{mine ? t("yourReview") : t("writeReview")}</p>
      <div role="radiogroup" aria-label={t("stars")} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={t("starsN", { n })} onClick={() => setRating(n)} className="rounded p-0.5">
            <Star className={cn("size-6 transition-colors", n <= rating ? "fill-copper text-copper" : "text-line-strong")} aria-hidden />
          </button>
        ))}
      </div>
      {state.fieldErrors?.rating && <p className="text-[13px] text-error">{state.fieldErrors.rating}</p>}
      <label className="sr-only" htmlFor="review-body">
        {t("reviewBody")}
      </label>
      <textarea id="review-body" name="body" rows={3} maxLength={2000} defaultValue={mine?.body ?? ""} placeholder={t("reviewPlaceholder")} className={cn(inputClass, "resize-y")} />
      <FormMessage error={state.error} message={state.message} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-44">
          <SubmitButton variant="secondary">{mine ? t("updateReview") : t("postReview")}</SubmitButton>
        </div>
        {mine && (
          <button type="button" disabled={removing} onClick={() => startRemove(async () => void (await deleteReviewAction(productId)))} className="text-sm text-ink-muted hover:text-error">
            {removing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("deleteReview")}
          </button>
        )}
      </div>
    </form>
  );
}
