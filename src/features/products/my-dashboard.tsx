import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Bookmark, Pencil, Plus, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMyProfile } from "@/features/profiles/queries";
import { getLabels } from "@/i18n/labels-server";
import { ButtonLink, Chip, ProductGlyph } from "@/components/ui/primitives";
import { getMyProducts } from "./queries";
import { amIModerator } from "@/features/moderation/queries";
import { TrustCard } from "@/features/notifications/trust-card";

const tone: Record<string, "neutral" | "primary" | "emerald" | "copper" | "ruby" | "violet"> = {
  draft: "neutral", in_review: "violet", published: "emerald", needs_changes: "copper", rejected: "ruby", suspended: "ruby", archived: "neutral", submitted: "violet", scanning: "violet",
};

/** The signed-in maker's real dashboard: their software (every status) and bookmarks. */
export async function MyDashboard() {
  const t = await getTranslations("myDashboard");
  const L = await getLabels();
  const [profile, products, bookmarks, isMod] = await Promise.all([getMyProfile(), getMyProducts(), getMyBookmarks(), amIModerator()]);
  if (!profile) return null;
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">{t("welcome", { name: profile.display_name.split(" ")[0] })}</h1>
          <p className="text-sm text-ink-muted">{t("status", { trust: L.trust[profile.trust_level], karma: profile.karma })}</p>
        </div>
        {isMod && (
          <ButtonLink href="/admin" variant="secondary">
            <ShieldCheck className="size-4" aria-hidden /> {t("admin")}
          </ButtonLink>
        )}
        <ButtonLink href="/publish">
          <Plus className="size-4" aria-hidden /> {t("publish")}
        </ButtonLink>
      </div>

      <section aria-labelledby="mine-h" className="rounded-xl elev-1">
        <h2 id="mine-h" className="px-5 pb-2 pt-4 font-medium text-ink">
          {t("yourSoftware")}
        </h2>
        {products.length ? (
          <ul className="divide-y divide-line">
            {products.map((p) => {
              const editable = p.status === "draft" || p.status === "needs_changes";
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <ProductGlyph glyph={p.glyph} hue={p.hue} size={36} />
                  <div className="min-w-0 flex-1">
                    {p.status === "published" ? (
                      <Link href={`/products/${p.slug}`} className="font-medium text-ink hover:underline">
                        {p.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink">{p.title}</span>
                    )}
                    <p className="text-xs text-ink-muted">
                      {p.version ? `v${p.version}, ` : ""}
                      {t("updated", { date: p.updatedAt })}
                    </p>
                    {p.note && <p className="mt-1 text-xs text-copper">{t("moderatorNote", { note: p.note })}</p>}
                  </div>
                  <Chip tone={tone[p.status] ?? "neutral"}>{t(`state.${p.status}`)}</Chip>
                  {editable && (
                    <Link href={`/publish?id=${p.id}`} className="inline-flex items-center gap-1.5 text-sm text-primary-text hover:underline">
                      <Pencil className="size-3.5" aria-hidden /> {t("continue")}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 pb-5 text-sm text-ink-2">
            {t("noSoftware")}{" "}
            <Link href="/publish" className="font-medium text-primary-text hover:underline">
              {t("publishFirst")}
            </Link>
          </p>
        )}
      </section>

      <TrustCard />

      <section aria-labelledby="bm-h">
        <h2 id="bm-h" className="mb-3 flex items-center gap-2 font-medium text-ink">
          <Bookmark className="size-4 text-ink-muted" aria-hidden /> {t("bookmarks")}
        </h2>
        {bookmarks.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((b) => (
              <li key={b.slug}>
                <Link href={`/products/${b.slug}`} className="flex items-center gap-3 rounded-lg elev-1 p-3 hover:border-line-strong">
                  <ProductGlyph glyph={b.glyph} hue={b.hue} size={36} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{b.title}</span>
                    <span className="block truncate text-xs text-ink-muted">{b.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">{t("noBookmarks")}</p>
        )}
      </section>
    </div>
  );
}

async function getMyBookmarks() {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return [];
  const { data } = await supabase
    .from("bookmarks")
    .select("created_at, product:products!inner(slug, title, tagline, glyph, hue, status)")
    .eq("user_id", uid)
    .eq("product.status", "published")
    .order("created_at", { ascending: false })
    .limit(30);
  return (data ?? []).map((b) => b.product);
}
