import { cn } from "@/lib/utils";

/**
 * Mark: an open bracket (the build) closing around a spark (the idea).
 * The spark is Lyrical Copper, the tile is Iguazu → Salamanca Blue.
 */
export function LogoMark({ className, gradientId = "obh-g" }: { className?: string; gradientId?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary-grad-start)" />
          <stop offset="1" stopColor="var(--primary-grad-end)" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill={`url(#${gradientId})`} />
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="none" stroke="color-mix(in oklab, var(--c-arctic-white) 28%, transparent)" />
      <path d="M12.5 9H9.5v14h3M19.5 9h3v14h-3" fill="none" stroke="var(--c-arctic-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 11.2l1.15 3.65L20.8 16l-3.65 1.15L16 20.8l-1.15-3.65L11.2 16l3.65-1.15z" fill="var(--accent-copper)" />
    </svg>
  );
}

export function Logo({ className, gradientId }: { className?: string; gradientId?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark gradientId={gradientId} />
      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
        OpenBuild<span className="font-normal text-ink-2"> Hub</span>
      </span>
    </span>
  );
}
