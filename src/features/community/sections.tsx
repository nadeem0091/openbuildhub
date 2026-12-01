import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { Maker, Review } from "@/lib/types";
import { Avatar, Rating } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { getViewer } from "./queries";
import { BookmarkButton, FollowButton, HelpfulButton, ReviewForm } from "./buttons";

/** Bookmark + follow for the software page (personal; render inside <Suspense>). */
export async function ProductViewerActions({ productId, maker }: { productId: string; maker: string }) {
  const v = await getViewer({ productId, makerUsername: maker });
  return (
    <div className="grid grid-cols-2 gap-2">
      <BookmarkButton productId={productId} initial={v.bookmarked} signedIn={v.signedIn} />
      <FollowButton username={maker} initial={v.following} signedIn={v.signedIn} isSelf={v.isSelf} />
    </div>
  );
}

/** Follow button for a maker profile (personal; render inside <Suspense>). */
export async function MakerFollow({ username }: { username: string }) {
  const v = await getViewer({ makerUsername: username });
  return <FollowButton username={username} initial={v.following} signedIn={v.signedIn} isSelf={v.isSelf} />;
}

/** Review list with helpful buttons + the viewer's own review form. */
export async function ReviewsBlock({ productId, reviews, makers }: { productId: string; reviews: Review[]; makers: Record<string, Maker> }) {
  const t = await getTranslations("community");
  const v = await getViewer({ productId });
  return (
    <>
      <div className="mt-4">
        {!v.signedIn ? (
          <p className="text-sm text-ink-2">
            <Link href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
              {t("signInToReview")}
            </Link>
          </p>
        ) : v.isOwner ? (
          <p className="text-sm text-ink-muted">{t("ownSoftware")}</p>
        ) : v.tooNew && !v.myReview ? (
          <p className="text-sm text-ink-muted">{t("tooNew")}</p>
        ) : (
          <ReviewForm productId={productId} mine={v.myReview} />
        )}
      </div>
      {reviews.length ? (
        <ul className="mt-4 space-y-3">
          {reviews.map((r) => {
            const a = makers[r.author];
            return (
              <li key={r.id ?? r.author + r.date} className="rounded-lg elev-1 p-4">
                <div className="flex items-center gap-2.5">
                  {a && <Avatar maker={a} size={28} />}
                  <span className="text-sm font-medium text-ink">{a?.displayName ?? r.author}</span>
                  <Rating value={r.rating} className="ml-auto" />
                </div>
                {r.body && <p className="mt-2 text-sm leading-relaxed text-ink-2">{r.body}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span>{formatDate(r.date)}</span>
                  {r.id && <HelpfulButton reviewId={r.id} count={r.helpful} initial={v.helpful.includes(r.id)} canVote={v.signedIn && r.author !== v.username} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-2">{t("noReviews")}</p>
      )}
    </>
  );
}
