import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUp, CalendarClock, Check, Circle, Clock, Flag, Info, MessageSquare, Target } from "lucide-react";
import { getIdea, getIdeaSlugs, getMakerMap, getProduct } from "@/lib/data";
import { platformLabel, statusLabel } from "@/lib/labels";
import { Avatar, ButtonLink, Chip, ProductGlyph, TrustBadge } from "@/components/ui/primitives";
import { BuildLine } from "@/components/build-line";
import { Tabs } from "@/components/ui/tabs";
import { formatCount, formatDate } from "@/lib/utils";

export async function generateStaticParams() {
  return (await getIdeaSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/ideas/[slug]">): Promise<Metadata> {
  const i = await getIdea((await props.params).slug);
  return i ? { title: i.title, description: i.problem } : {};
}

function addDays(iso: string, d: number) {
  const t = new Date(iso + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
}

export default async function IdeaPage(props: PageProps<"/ideas/[slug]">) {
  const { slug } = await props.params;
  const idea = await getIdea(slug);
  if (!idea) notFound();
  const makers = await getMakerMap();
  const author = makers[idea.author];
  const selected = idea.proposals.find((p) => p.selected);
  const builder = selected ? makers[selected.maker] : undefined;
  const product = idea.builtProduct ? await getProduct(idea.builtProduct) : null;
  const last = idea.updates.at(-1);
  const progress = idea.status === "completed" ? 100 : (last?.progress ?? 0);
  const doneCount = Math.round((progress / 100) * idea.mustHave.length);
  const canPropose = idea.status === "open" || idea.status === "receiving_proposals";

  const overview = (
    <div className="grid gap-8 md:grid-cols-2">
      <section>
        <h2 className="text-sm font-medium text-ink-muted">The problem</h2>
        <p className="mt-2 text-[15px] leading-[1.7] text-ink">{idea.problem}</p>
        <h2 className="mt-6 text-sm font-medium text-ink-muted">What the software should do</h2>
        <p className="mt-2 text-[15px] leading-[1.7] text-ink">{idea.wants}</p>
        <h2 className="mt-6 text-sm font-medium text-ink-muted">Who will use it</h2>
        <p className="mt-2 text-[15px] text-ink">{idea.audience}</p>
      </section>
      <section className="space-y-4">
        <div className="rounded-lg elev-1 p-5">
          <h2 className="font-medium text-ink">Must have</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            {idea.mustHave.map((m) => (
              <li key={m} className="flex gap-2">
                <Target className="mt-0.5 size-4 shrink-0 text-copper" aria-hidden /> {m}
              </li>
            ))}
          </ul>
          {idea.niceToHave.length > 0 && (
            <>
              <h2 className="mt-5 font-medium text-ink">Nice to have</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-2">
                {idea.niceToHave.map((m) => (
                  <li key={m} className="flex gap-2">
                    <Circle className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden /> {m}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="flex gap-2 text-xs leading-relaxed text-ink-muted">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Posting an idea gives no rights to OpenBuild Hub. Public ideas can be built by anyone. Any private deal between owner and builder is theirs alone.
        </p>
      </section>
    </div>
  );

  const proposals = idea.proposals.length ? (
    <ul className="grid gap-3">
      {idea.proposals.map((p) => {
        const m = makers[p.maker];
        return (
          <li key={p.maker} className={`rounded-lg p-5 ${p.selected ? "elev-2 border-secondary-border bg-[linear-gradient(180deg,var(--secondary-subtle),transparent)]" : "elev-1"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <Avatar maker={m} size={36} />
              <div>
                <Link href={`/makers/${m.username}`} className="font-medium text-ink hover:underline">
                  {m.displayName}
                </Link>
                <div>
                  <TrustBadge level={m.trustLevel} />
                </div>
              </div>
              {p.selected && (
                <Chip tone="violet" className="ml-auto">
                  <Check className="size-3" aria-hidden /> Selected by the idea owner
                </Chip>
              )}
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink">{p.approach}</p>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-ink-muted">Stack</dt>
                <dd className="text-ink-2">{p.stack}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-ink-muted">Estimate</dt>
                <dd className="text-ink-2">{p.estimate}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  ) : (
    <div className="rounded-lg border border-dashed border-line-strong p-8 text-center">
      <p className="font-display text-lg font-semibold text-ink">No proposals yet</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">Could you build this? Describe your approach, stack and a rough timeline. The idea owner picks one builder; everyone else can still publish an alternative.</p>
    </div>
  );

  const buildRoom = builder ? (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-6">
        {/* milestones */}
        <section className="rounded-xl elev-2 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-ink">Milestones</h2>
            <span className="text-sm text-ink-muted tabular">
              {doneCount} of {idea.mustHave.length} done
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--secondary),var(--primary))]" style={{ width: `${progress}%` }} />
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {idea.mustHave.map((m, i) => {
              const done = i < doneCount;
              return (
                <li key={m} className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm ${done ? "border-line bg-surface-muted text-ink-2" : "border-line text-ink"}`}>
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full ${done ? "bg-emerald text-bg" : "border border-line-strong"}`}>{done && <Check className="size-3" strokeWidth={3} aria-hidden />}</span>
                  <span className={done ? "line-through decoration-line-strong" : ""}>{m}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* timeline */}
        <section>
          <h2 className="font-medium text-ink">Progress updates</h2>
          {idea.updates.length ? (
            <ol className="relative mt-4 space-y-5 border-l border-line pl-6">
              {[...idea.updates].reverse().map((u) => (
                <li key={u.date} className="relative">
                  <span className="absolute -left-[33px] top-0 grid size-4 place-items-center rounded-full bg-bg ring-1 ring-secondary-border">
                    <span className="size-1.5 rounded-full bg-violet" />
                  </span>
                  <div className="rounded-lg elev-1 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{formatDate(u.date)}</span>
                      <span className="font-medium text-violet tabular">{u.progress}%</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink">{u.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-ink-2">The builder hasn’t posted an update yet.</p>
          )}
        </section>
      </div>

      <aside className="space-y-4">
        <section className="rounded-lg elev-1 p-4">
          <h2 className="text-sm font-medium text-ink">Team</h2>
          <ul className="mt-3 space-y-3">
            {[
              { m: author, role: "Idea owner" },
              { m: builder, role: "Builder" },
            ].map(({ m, role }) => (
              <li key={role} className="flex items-center gap-3">
                <Avatar maker={m} size={32} />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-ink">{m.displayName}</p>
                  <p className="text-xs text-ink-muted">{role}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        {idea.status !== "completed" && last && (
          <section className="rounded-lg border border-line p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-ink">
              <CalendarClock className="size-4 text-violet" aria-hidden /> Next update due
            </p>
            <p className="mt-1 text-ink-2">{formatDate(addDays(last.date, 14))}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">If 30 days pass without an update, the selection is released and the idea reopens.</p>
          </section>
        )}
        <section className="rounded-lg border border-line p-4 text-sm">
          <p className="font-medium text-ink">Plan</p>
          <p className="mt-1 text-ink-2">{selected!.stack}</p>
          <p className="mt-1 flex items-center gap-1.5 text-ink-muted">
            <Clock className="size-3.5" aria-hidden /> {selected!.estimate} estimated
          </p>
        </section>
      </aside>
    </div>
  ) : (
    <div className="rounded-lg border border-dashed border-line-strong p-8 text-center">
      <p className="font-display text-lg font-semibold text-ink">The build room opens when a builder is selected</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">Milestones, progress updates and the team will appear here.</p>
    </div>
  );

  return (
    <article>
      <header className="ambient relative -mt-[72px] pt-[72px]">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-muted">
            <Link href="/ideas" className="hover:text-ink">
              Idea Board
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-2">{statusLabel[idea.status]}</span>
          </nav>
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                {idea.platforms.map((p) => (
                  <Chip key={p}>{platformLabel[p]}</Chip>
                ))}
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[44px]">{idea.title}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-2">
                <span className="inline-flex items-center gap-2">
                  <Avatar maker={author} size={22} /> Posted by {author.displayName} on {formatDate(idea.created)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <MessageSquare className="size-3.5" aria-hidden /> {idea.comments} comments
                </span>
              </p>
            </div>
            <div className="flex shrink-0 gap-3 md:flex-col md:items-stretch">
              <div className="flex items-center gap-3 rounded-lg glass-strong px-4 py-3">
                <ArrowUp className="size-5 text-copper" aria-hidden />
                <div>
                  <p className="font-display text-2xl font-semibold leading-none text-ink tabular">{formatCount(idea.votes)}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">people want this</p>
                </div>
              </div>
              {canPropose && (
                <ButtonLink href="#proposals" variant="secondary">
                  Send a proposal
                </ButtonLink>
              )}
            </div>
          </div>
          <div className="mt-10 rounded-xl glass p-5 sm:px-8 sm:py-6">
            <BuildLine status={idea.status} size="lg" />
          </div>
          {product && (
            <Link href={`/products/${product.slug}`} className="mt-4 flex items-center gap-4 rounded-xl border border-[color-mix(in_oklab,var(--accent-emerald)_35%,var(--border))] bg-success-bg p-4 transition-colors hover:border-emerald">
              <ProductGlyph glyph={product.glyph} hue={product.hue} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-emerald">Built and released</p>
                <p className="font-display text-lg font-semibold text-ink">{product.title}</p>
              </div>
              <span className="hidden text-sm text-ink-2 sm:block">{formatCount(product.downloads)} downloads</span>
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Tabs
          tabs={[
            { key: "overview", label: "Overview", panel: overview },
            { key: "proposals", label: `Proposals (${idea.proposals.length})`, panel: proposals },
            { key: "build", label: "Build room", panel: buildRoom },
          ]}
        />
        <Link href="/safety#report" className="mt-10 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ruby">
          <Flag className="size-3.5" aria-hidden /> Report this idea
        </Link>
      </div>
    </article>
  );
}
