import Link from "next/link";
import { ArrowUp, FileSearch, Fingerprint, Lightbulb, ScanLine, Search, ShieldCheck, UserCheck } from "lucide-react";
import { getIdea, getIdeas, getMakerMap, getMakers, getProduct, getProducts } from "@/lib/data";
import { kindIcon } from "@/components/platform-icon";
import { kinds } from "@/lib/labels";
import { ProductScreen } from "@/components/product-screen";
import { Avatar, ButtonLink, SectionHead, TrustBadge } from "@/components/ui/primitives";
import { ProductCard, ProductFeature } from "@/components/product-card";
import { IdeaCard } from "@/components/idea-card";
import { BuildLine } from "@/components/build-line";
import { HeroStage } from "@/components/home/hero-stage";
import { MobileStory } from "@/components/home/mobile-story";
import { formatCount } from "@/lib/utils";

export default async function Home() {
  const [all, wanted, built, makers, makerMap, storyIdea, storyProduct] = await Promise.all([
    getProducts({ sort: "trending" }),
    getIdeas({ status: ["open", "receiving_proposals"], sort: "top" }),
    getIdeas({ status: ["completed"] }),
    getMakers(),
    getMakerMap(),
    getIdea("offline-khata-for-shops"),
    getProduct("dukaan-ledger"),
  ]);
  const builtProducts = (await Promise.all(built.map((i) => getProduct(i.builtProduct!)))).filter(Boolean);

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="ambient relative -mt-[72px] overflow-hidden pt-[72px]">
        <div className="grid-floor pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_560px] lg:pb-24 lg:pt-16">
          <div className="max-w-xl">
            <h1 className="font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[68px]">
              Discover software.
              <br />
              Share ideas.
              <br />
              <span className="bg-[linear-gradient(100deg,var(--accent-copper),var(--accent-purple)_48%,var(--primary-text))] bg-clip-text text-transparent">Build together.</span>
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-2">
              A free community where makers publish desktop software, mobile apps, websites, templates and AI tools, people share what they need, and ideas become real products.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/explore" size="lg">
                Explore software
              </ButtonLink>
              <ButtonLink href="/ideas/new" variant="idea" size="lg">
                <Lightbulb className="size-4" aria-hidden /> Share an idea
              </ButtonLink>
              <ButtonLink href="/publish" variant="secondary" size="lg">
                Publish your work
              </ButtonLink>
            </div>

            <form action="/explore" className="mt-10" role="search">
              <label htmlFor="hero-q" className="sr-only">
                Search software
              </label>
              <div className="flex h-12 items-center gap-3 rounded-md elev-1 px-4 focus-within:border-primary-border focus-within:shadow-[0_0_0_4px_var(--primary-soft)]">
                <Search className="size-[18px] text-ink-muted" aria-hidden />
                <input id="hero-q" name="q" placeholder="What do you need? e.g. invoice, clinic website, subtitles" className="h-full flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted" />
              </div>
              <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                {kinds.map((k) => {
                  const Icon = kindIcon[k.key];
                  return (
                    <Link key={k.key} href={`/explore?type=${k.key}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface/60 px-3 py-1.5 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
                      <Icon className="size-3.5" aria-hidden /> {k.label}
                    </Link>
                  );
                })}
              </div>
            </form>
          </div>

          {storyIdea && storyProduct && (
            <>
              <HeroStage idea={storyIdea} product={storyProduct} author={makerMap[storyIdea.author]} builder={makerMap[storyProduct.maker]} />
              {/* Small screens: the same story as stacked layers */}
              <MobileStory idea={storyIdea} product={storyProduct} author={makerMap[storyIdea.author]} builder={makerMap[storyProduct.maker]} />
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-24 px-4 sm:px-6">
        {/* ---------------- Trending ---------------- */}
        <section>
          <SectionHead title="Trending this week" intro="Most downloaded over the last seven days." action={<ButtonLink href="/explore" variant="secondary" size="sm">Explore all</ButtonLink>} />
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {all.slice(0, 4).map((p) => (
              <div key={p.slug} className="w-[78%] shrink-0 snap-start sm:w-auto">
                <ProductCard product={p} maker={makerMap[p.maker]} />
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- Most wanted ideas ---------------- */}
        <section className="grid gap-10 lg:grid-cols-[minmax(0,380px)_1fr]">
          <div>
            <h2 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink">This software doesn’t exist yet.</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              People describe the tool, app or website they need in plain words. Upvotes show how many others need it too. Makers send proposals, the idea owner picks one, and everyone watches it get built.
            </p>
            <BuildLine status="in_progress" size="md" className="mt-8" />
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/ideas" variant="secondary">
                Browse ideas
              </ButtonLink>
              <ButtonLink href="/ideas/new" variant="ghost" className="text-copper hover:text-copper">
                <Lightbulb className="size-4" aria-hidden /> Post yours
              </ButtonLink>
            </div>
          </div>
          <div className="grid gap-3">
            {wanted.slice(0, 3).map((i) => (
              <IdeaCard key={i.slug} idea={i} makers={makerMap} />
            ))}
          </div>
        </section>

        {/* ---------------- Built from ideas ---------------- */}
        <section>
          <SectionHead title="Recently built from ideas" intro="Each of these started as a request on the Idea Board." action={<ButtonLink href="/ideas/built" variant="secondary" size="sm">Wall of built ideas</ButtonLink>} />
          <div className="grid gap-4 lg:grid-cols-2">
            {builtProducts.slice(0, 2).map((p) => (
              <ProductFeature key={p!.slug} product={p!} maker={makerMap[p!.maker]} />
            ))}
          </div>
        </section>

        {/* ---------------- Types of software ---------------- */}
        <section>
          <SectionHead title="Every kind of software" intro="Programs for your PC, apps for your phone, whole websites, templates you can reuse, AI tools and the scripts that glue it all together." />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kinds.map((k, i) => {
              const Icon = kindIcon[k.key];
              const count = all.filter((x) => x.kinds.includes(k.key)).length;
              return (
                <Link
                  key={k.key}
                  href={`/explore?type=${k.key}`}
                  className={`group relative flex flex-col justify-between gap-6 overflow-hidden rounded-lg elev-1 p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong sm:p-5 ${i === 0 ? "col-span-2" : ""}`}
                >
                  <span className="grid size-10 place-items-center rounded-[10px] bg-surface-muted text-ink-2 transition-colors group-hover:bg-primary-soft group-hover:text-primary-text">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {i === 0 && (
                    <span aria-hidden className="pointer-events-none absolute -right-10 top-5 hidden h-32 w-60 [perspective:900px] sm:block">
                      <span className="block size-full opacity-80 [transform:rotateY(-18deg)_rotateX(8deg)]">
                        <ProductScreen hue={214} platform="windows" seed={3} />
                      </span>
                    </span>
                  )}
                  <span>
                    <span className={`block font-medium text-ink ${i === 0 ? "font-display text-xl" : "text-[15px]"}`}>{k.label}</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">{k.hint}</span>
                    <span className="mt-2 block text-xs text-ink-2 tabular">{count} listed</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ---------------- Makers ---------------- */}
        <section>
          <SectionHead title="Featured makers" intro="People shipping useful things, often for someone who asked." action={<ButtonLink href="/makers" variant="secondary" size="sm">All makers</ButtonLink>} />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
            {makers.slice(0, 4).map((m) => (
              <Link key={m.username} href={`/makers/${m.username}`} className="w-64 shrink-0 snap-start rounded-lg elev-1 p-4 transition-colors hover:border-line-strong sm:w-auto">
                <div className="flex items-center gap-3">
                  <Avatar maker={m} size={44} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{m.displayName}</p>
                    <TrustBadge level={m.trustLevel} />
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-[13px] leading-snug text-ink-2">{m.bio}</p>
                <p className="mt-3 text-xs text-ink-muted tabular">{formatCount(m.karma)} karma</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ---------------- How it works + safety ---------------- */}
        <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl elev-2 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">How it works</h2>
            <ol className="mt-6 grid gap-6 sm:grid-cols-3">
              {[
                { icon: Lightbulb, tone: "text-copper bg-warning-bg", title: "Ask", body: "Describe the software you need. No technical words required." },
                { icon: ArrowUp, tone: "text-violet bg-secondary-soft", title: "Match", body: "Others upvote. Makers propose. You pick who builds it." },
                { icon: ShieldCheck, tone: "text-emerald bg-success-bg", title: "Download", body: "The finished work is scanned, reviewed and free for everyone." },
              ].map((s, i) => (
                <li key={s.title}>
                  <span className={`grid size-10 place-items-center rounded-[10px] ${s.tone}`}>
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <p className="mt-3 font-medium text-ink">
                    <span className="text-ink-muted tabular">{i + 1}.</span> {s.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative overflow-hidden rounded-xl elev-2 p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-success-bg blur-3xl" aria-hidden />
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Our safety promise</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">Every hosted file passes four checks before anyone can download it. You can see each result on its page.</p>
            <ul className="mt-5 space-y-3 text-sm">
              {[
                [ScanLine, "Antivirus scan (ClamAV)"],
                [FileSearch, "Hash check against 70+ engines (VirusTotal)"],
                [Fingerprint, "Signature and signer checks for EXE and APK"],
                [UserCheck, "Human review for new makers"],
              ].map(([Icon, text]) => {
                const I = Icon as typeof ScanLine;
                return (
                  <li key={text as string} className="flex items-center gap-3 text-ink">
                    <I className="size-4 text-emerald" aria-hidden /> {text as string}
                  </li>
                );
              })}
            </ul>
            <Link href="/safety" className="mt-6 inline-block text-sm font-medium text-primary-text underline-offset-4 hover:underline">
              How scanning works
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
