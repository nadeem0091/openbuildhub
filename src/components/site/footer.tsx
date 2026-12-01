import Link from "next/link";
import { Logo } from "@/components/site/logo";

const cols = [
  { title: "Discover", links: [["Explore software", "/explore"], ["Ideas", "/ideas"], ["Building now", "/ideas/building"], ["Wall of built ideas", "/ideas/built"], ["Makers", "/makers"]] },
  { title: "Make", links: [["Publish your work", "/publish"], ["Share an idea", "/ideas/new"], ["Your dashboard", "/dashboard"]] },
  { title: "Trust", links: [["Safety & scanning", "/safety"], ["Community guidelines", "/safety#guidelines"], ["Report a problem", "/safety#report"]] },
];

export function SiteFooter({ demo }: { demo: boolean }) {
  return (
    <footer className="mt-24 border-t border-line pb-28 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Logo gradientId="obh-g-footer" />
          <p className="mt-3 text-sm leading-relaxed text-ink-2">Free to publish, free to download, free to ask for the app you need.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold text-ink">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-ink-2 hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-ink-muted sm:px-6">
        <span>© 2026 OpenBuild Hub. Software is provided by its makers; scanning reduces risk but cannot remove it.</span>
        {demo && <span className="rounded-full border border-dashed border-line-strong px-2.5 py-1">Preview build: makers, apps and ideas shown are fictional sample data</span>}
      </div>
    </footer>
  );
}
