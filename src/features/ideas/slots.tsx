import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { Idea, IdeaComment, Maker } from "@/lib/types";
import { Avatar } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { getIdeaViewer } from "./queries";
import { ReportButton } from "@/features/reports/report-button";
import { CancelIdea, ChooseBuilder, CommentForm, DeleteComment, LinkSoftware, ProposalForm, UpdateForm, VoteButton, WithdrawProposal } from "./controls";

/**
 * Per-visitor parts of an idea page. Each one reads the session, so each is
 * rendered inside <Suspense> while the rest of the page stays cached.
 */
const OPEN = ["open", "receiving_proposals"];
const BUILDING = ["builder_selected", "in_progress", "beta"];

export async function VoteSlot({ idea }: { idea: Idea }) {
  if (!idea.id || ["closed", "cancelled"].includes(idea.status)) return null;
  const v = await getIdeaViewer(idea.id);
  return <VoteButton ideaId={idea.id} slug={idea.slug} votes={idea.votes} voted={v.voted} signedIn={v.signedIn} own={v.username === idea.author} />;
}

export async function OwnerSlot({ idea }: { idea: Idea }) {
  if (!idea.id || ![...OPEN, "expired"].includes(idea.status)) return null;
  const v = await getIdeaViewer(idea.id);
  return v.username === idea.author ? <CancelIdea ideaId={idea.id} /> : null;
}

/** Under each proposal: "Choose this builder" for the idea owner while the idea is open. */
export async function ChooseSlot({ idea, proposalId, name }: { idea: Idea; proposalId?: string; name: string }) {
  if (!idea.id || !proposalId || !OPEN.includes(idea.status)) return null;
  const v = await getIdeaViewer(idea.id);
  return v.username === idea.author ? <ChooseBuilder proposalId={proposalId} name={name} /> : null;
}

export async function ProposalSlot({ idea }: { idea: Idea }) {
  if (!idea.id || !OPEN.includes(idea.status)) return null;
  const t = await getTranslations("ideaActions");
  const v = await getIdeaViewer(idea.id);
  if (!v.signedIn) {
    return (
      <p className="mt-6 text-sm text-ink-2">
        <Link href={`/login?next=/ideas/${idea.slug}`} className="font-medium text-primary-text hover:underline">{t("signIn")}</Link> {t("toPropose")}
      </p>
    );
  }
  if (v.username === idea.author) return <p className="mt-6 text-sm text-ink-muted">{t("ownerChooses")}</p>;
  const mine = v.myProposal && v.myProposal.status !== "withdrawn" ? v.myProposal : null;
  return (
    <div className="mt-6 space-y-2" id="send-proposal">
      {(!v.myProposal || ["active", "withdrawn"].includes(v.myProposal.status)) && <ProposalForm ideaId={idea.id} existing={mine} />}
      {mine?.status === "active" && <WithdrawProposal proposalId={mine.id} />}
    </div>
  );
}

/** Build room tools for the selected builder only. */
export async function BuilderSlot({ idea }: { idea: Idea }) {
  if (!idea.id || !BUILDING.includes(idea.status)) return null;
  const builder = idea.proposals.find((p) => p.selected)?.maker;
  const v = await getIdeaViewer(idea.id);
  if (!builder || v.username !== builder) return null;
  return (
    <div className="mt-6 space-y-4">
      <UpdateForm ideaId={idea.id} lastProgress={idea.updates.at(-1)?.progress ?? 0} />
      <LinkSoftware ideaId={idea.id} products={v.myProducts} as="complete" />
    </div>
  );
}

/** Other makers can always add their own software as another solution. */
export async function SolutionSlot({ idea }: { idea: Idea }) {
  if (!idea.id || ["closed", "cancelled"].includes(idea.status)) return null;
  const v = await getIdeaViewer(idea.id);
  const builder = idea.proposals.find((p) => p.selected)?.maker;
  if (!v.signedIn || v.username === builder || !v.myProducts.length) return null;
  return <LinkSoftware ideaId={idea.id} products={v.myProducts} as="solution" />;
}

export async function CommentsSlot({ idea, comments, makers }: { idea: Idea; comments: IdeaComment[]; makers: Record<string, Maker> }) {
  const t = await getTranslations("ideaActions");
  const v = idea.id ? await getIdeaViewer(idea.id) : null;
  const closed = ["closed", "cancelled"].includes(idea.status);
  return (
    <section aria-labelledby="comments-h" className="mt-12">
      <h2 id="comments-h" className="font-medium text-ink">{t("commentsTitle", { count: comments.length })}</h2>
      {comments.length > 0 && (
        <ul className="mt-4 space-y-4">
          {comments.map((c) => {
            const m = makers[c.author];
            return (
              <li key={c.id} className="flex gap-3">
                {m && <Avatar maker={m} size={28} />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-muted">
                    <Link href={`/makers/${c.author}`} className="font-medium text-ink hover:underline">{m?.displayName ?? c.author}</Link> · {formatDate(c.date)}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{c.body}</p>
                </div>
                {v?.username === c.author ? (
                  <DeleteComment commentId={c.id} />
                ) : (
                  <ReportButton targetType="comment" targetId={c.id} signedIn={Boolean(v?.signedIn)} next={`/ideas/${idea.slug}`} compact />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-5 max-w-2xl">
        {closed ? null : v?.signedIn ? (
          idea.id && <CommentForm ideaId={idea.id} />
        ) : (
          <p className="text-sm text-ink-2">
            <Link href={`/login?next=/ideas/${idea.slug}`} className="font-medium text-primary-text hover:underline">{t("signIn")}</Link> {t("toComment")}
          </p>
        )}
      </div>
    </section>
  );
}
