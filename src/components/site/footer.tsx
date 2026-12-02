import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/site/logo";

const cols = [
  { title: "discover", links: [["exploreSoftware", "/explore"], ["ideas", "/ideas"], ["building", "/ideas/building"], ["wall", "/ideas/built"], ["makers", "/makers"]] },
  { title: "make", links: [["publish", "/publish"], ["shareIdea", "/ideas/new"], ["dashboard", "/dashboard"]] },
  { title: "trust", links: [["safety", "/safety"], ["guidelines", "/safety#guidelines"], ["report", "/safety#report"], ["terms", "/terms"], ["privacy", "/privacy"], ["legalRequests", "/copyright"]] },
] as const;

export async function SiteFooter({ demo }: { demo: boolean }) {
  const t = await getTranslations("footer");
  return (
    <footer className="mt-24 border-t border-line pb-28 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Logo gradientId="obh-g-footer" />
          <p className="mt-3 text-sm leading-relaxed text-ink-2">{t("tagline")}</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold text-ink">{t(c.title)}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map(([key, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-ink-2 hover:text-ink">
                    {t(key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-ink-muted sm:px-6">
        <span>{t("copyright", { year: 2026 })}</span>
        {demo && <span className="rounded-full border border-dashed border-line-strong px-2.5 py-1">{t("preview")}</span>}
      </div>
    </footer>
  );
}
