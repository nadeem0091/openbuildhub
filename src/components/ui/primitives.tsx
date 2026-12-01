import Link from "next/link";
import { BadgeCheck, Bot, Hand, Sparkles, Star } from "lucide-react";
import { cn, hueStyle } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import type { BuildMethod, Maker, TrustLevel } from "@/lib/types";
import type { ComponentProps, ReactNode } from "react";

/* ---------------- Button ---------------- */
type Variant = "primary" | "secondary" | "ghost" | "idea";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap select-none transition-[background-color,box-shadow,transform,color,border-color] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:bg-none disabled:bg-disabled disabled:text-ink-muted disabled:shadow-none disabled:border-transparent";
const variants: Record<Variant, string> = {
  primary:
    "text-on-accent bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),0_1px_2px_var(--glass-shadow),0_8px_24px_-10px_var(--primary-glow)] hover:shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_28%,transparent),0_1px_2px_var(--glass-shadow),0_10px_28px_-8px_var(--primary-glow)] hover:brightness-[1.06]",
  idea:
    "text-on-accent bg-[linear-gradient(180deg,color-mix(in_oklab,var(--c-lyrical-copper)_88%,var(--c-english-white)),var(--c-lyrical-copper))] shadow-[inset_0_1px_0_var(--glass-highlight),0_8px_22px_-12px_var(--c-lyrical-copper)] hover:brightness-110",
  secondary: "elev-1 text-ink hover:bg-hover hover:border-line-strong",
  ghost: "text-ink-2 hover:text-ink hover:bg-hover",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-sm",
  md: "h-10 px-4 text-sm rounded-[10px]",
  lg: "h-12 px-5 text-[15px] rounded-md",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

/* ---------------- Chip / badge ---------------- */
export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "primary" | "violet" | "copper" | "emerald" | "ruby"; className?: string }) {
  const tones = {
    neutral: "bg-surface-muted text-ink-2 border-line",
    primary: "bg-primary-soft text-primary-text border-primary-border",
    violet: "bg-secondary-soft text-violet border-secondary-border",
    copper: "bg-warning-bg text-copper border-[color-mix(in_oklab,var(--accent-copper)_35%,transparent)]",
    emerald: "bg-success-bg text-emerald border-[color-mix(in_oklab,var(--accent-emerald)_35%,transparent)]",
    ruby: "bg-error-bg text-ruby border-[color-mix(in_oklab,var(--accent-ruby)_35%,transparent)]",
  } as const;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium leading-5", tones[tone], className)}>
      {children}
    </span>
  );
}

/* ---------------- Logo tile for a product ---------------- */
export function ProductGlyph({ glyph, hue, size = 48, className }: { glyph: string; hue: number; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ ...hueStyle(hue), width: size, height: size, fontSize: size * 0.36 }}
      className={cn(
        "tint relative grid shrink-0 place-items-center overflow-hidden rounded-[28%] border border-glass-border font-display font-semibold tracking-tight text-on-accent",
        "bg-[linear-gradient(150deg,var(--tint),var(--tint-2))] shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_30%,transparent),inset_0_-8px_16px_color-mix(in_oklab,var(--c-diamond-black)_18%,transparent),0_6px_16px_-8px_var(--glass-shadow)]",
        className,
      )}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),transparent)]" />
      <span className="relative">{glyph}</span>
    </span>
  );
}

/* ---------------- Maker avatar ---------------- */
export function Avatar({ maker, size = 32, className }: { maker: Pick<Maker, "displayName" | "hue">; size?: number; className?: string }) {
  const initials = maker.displayName.split(" ").map((s) => s[0]).slice(0, 2).join("");
  return (
    <span
      aria-hidden
      style={{ ...hueStyle(maker.hue), width: size, height: size, fontSize: size * 0.38 }}
      className={cn("tint grid shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,var(--tint),var(--tint-2))] font-semibold text-on-accent ring-2 ring-bg", className)}
    >
      {initials}
    </span>
  );
}

export function TrustBadge({ level, compact }: { level: TrustLevel; compact?: boolean }) {
  const L = useLabels();
  if (level === "verified")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-text" title={L.trust.verified}>
        <BadgeCheck className="size-3.5" aria-hidden />
        {!compact && L.trust[level]}
      </span>
    );
  if (compact) return null;
  return <span className="text-xs text-ink-muted">{L.trust[level]}</span>;
}

export function MakerLink({ maker, size = 24 }: { maker: Maker; size?: number }) {
  return (
    <Link href={`/makers/${maker.username}`} className="group/maker inline-flex min-w-0 items-center gap-2 rounded-full">
      <Avatar maker={maker} size={size} />
      <span className="truncate text-sm text-ink-2 group-hover/maker:text-ink">{maker.displayName}</span>
      <TrustBadge level={maker.trustLevel} compact />
    </Link>
  );
}

/* ---------------- Rating ---------------- */
export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  const t = useTranslations("common");
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm tabular", className)}>
      <Star className="size-3.5 fill-copper text-copper" aria-hidden />
      <span className="font-medium text-ink">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-ink-muted">({count})</span>}
      <span className="sr-only">{t("outOf5")}</span>
    </span>
  );
}

export function BuildBadge({ method }: { method: BuildMethod }) {
  const L = useLabels();
  const Icon = method === "hand_coded" ? Hand : method === "ai_assisted" ? Sparkles : Bot;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
      <Icon className="size-3.5 text-violet" aria-hidden />
      {L.build[method]}
    </span>
  );
}

/* ---------------- Section heading ---------------- */
export function SectionHead({ title, intro, action, className }: { title: string; intro?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[28px]">{title}</h2>
        {intro && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
