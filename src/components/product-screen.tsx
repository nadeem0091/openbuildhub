import type { Platform } from "@/lib/types";
import type { KindKey } from "@/lib/labels";
import { cn, hueStyle } from "@/lib/utils";

/**
 * A drawn stand-in for a product screenshot, framed for its platform
 * (phone, browser, desktop window). Used until makers upload real
 * screenshots in Phase 2; then <ProductMedia> replaces it.
 */
export function ProductScreen({ hue, platform, kind, seed = 0, view = 0, className }: { hue: number; platform: Platform; kind?: KindKey; seed?: number; view?: number; className?: string }) {
  // view 1 = a detail/settings screen, so a gallery of the same product doesn't repeat itself
  if (view === 1 && kind !== "scripts" && platform !== "android" && platform !== "ios") return <SettingsScreen hue={hue} className={className} />;
  if (view === 2 && kind !== "scripts" && platform !== "android" && platform !== "ios") return <ChartScreen hue={hue} className={className} />;
  if (kind === "scripts") return <ScriptScreen hue={hue} className={className} />;
  if (kind === "templates") return <TemplateScreen hue={hue} seed={seed} className={className} />;
  if (kind === "extensions") return <ExtensionScreen hue={hue} seed={seed} className={className} />;
  if (kind === "web") return <WebScreen hue={hue} className={className} />;
  if (kind === "ai" && platform !== "android") return <ChatScreen hue={hue} className={className} />;
  const phone = platform === "android" || platform === "ios";
  const browser = platform === "web" || platform === "extension";
  const rows = [72, 54, 88, 40, 66, 58].map((w, i) => ((w + seed * 13 + i * 7) % 50) + 40);

  if (phone) {
    return (
      <div style={hueStyle(hue)} className={cn("tint mx-auto aspect-[9/17] h-full rounded-[18px] border border-glass-border bg-surface-elevated p-1.5 shadow-[0_20px_40px_-20px_var(--glass-shadow)]", className)}>
        <div className="flex h-full flex-col gap-1.5 overflow-hidden rounded-[13px] bg-bg-2 p-2">
          <div className="mx-auto h-1 w-8 rounded-full bg-line-strong" />
          <div className="h-10 rounded-md bg-[linear-gradient(135deg,var(--tint),var(--tint-2))]" />
          {rows.slice(0, 5).map((w, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className="size-3 rounded-full bg-[var(--tint-soft)]" />
              <span className="h-1.5 rounded-full bg-line-strong" style={{ width: `${w}%` }} />
            </div>
          ))}
          <div className="mt-auto h-5 rounded-md bg-[var(--tint)] opacity-90" />
        </div>
      </div>
    );
  }

  return (
    <div style={hueStyle(hue)} className={cn("tint flex h-full w-full flex-col overflow-hidden rounded-[10px] border border-glass-border bg-surface-elevated shadow-[0_24px_48px_-24px_var(--glass-shadow)]", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        {browser && <span className="ml-2 h-2 w-1/2 rounded-full bg-surface-muted" />}
      </div>
      <div className="flex min-h-0 flex-1">
        {!browser && (
          <div className="flex w-1/4 flex-col gap-1.5 border-r border-line bg-bg-2 p-2">
            <span className="h-1.5 w-3/4 rounded-full bg-[var(--tint)]" />
            {rows.slice(0, 4).map((w, i) => (
              <span key={i} className="h-1.5 rounded-full bg-line-strong" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <div className="flex gap-2">
            <div className="h-9 flex-1 rounded-md bg-[linear-gradient(135deg,var(--tint),var(--tint-2))]" />
            <div className="h-9 w-1/3 rounded-md bg-[var(--tint-soft)]" />
          </div>
          {rows.map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="h-1.5 rounded-full bg-line-strong" style={{ width: `${w}%` }} />
              <span className="ml-auto h-1.5 w-6 rounded-full bg-[var(--tint-soft)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Type-specific previews: the preview itself says what kind of software it is ---------- */

const frame = "tint flex h-full w-full flex-col overflow-hidden rounded-[10px] border border-glass-border shadow-[0_24px_48px_-24px_var(--glass-shadow)]";

/** Scripts: a terminal. Always dark, in both themes, like a real terminal. */
function ScriptScreen({ hue, className }: { hue: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn(frame, "bg-[var(--c-diamond-black)] font-mono text-[9px] leading-[1.7]", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-[var(--c-anthracite)] px-2">
        <span className="size-1.5 rounded-full bg-[var(--c-gunmetal)]" />
        <span className="size-1.5 rounded-full bg-[var(--c-gunmetal)]" />
        <span className="size-1.5 rounded-full bg-[var(--c-gunmetal)]" />
      </div>
      <div className="flex-1 px-3 py-2 text-[var(--c-silver-haze)]">
        <p>
          <span className="text-[var(--c-iguazu-blue)]">$</span> python run.py ./photos --dry-run
        </p>
        <p className="text-[var(--c-tempest-grey)]">scanning 1,204 files…</p>
        <p>
          IMG_2231.jpg <span className="text-[var(--c-tempest-grey)]">→</span> 2026-11-03_0912.jpg
        </p>
        <p>
          IMG_2232.jpg <span className="text-[var(--c-tempest-grey)]">→</span> 2026-11-03_0914.jpg
        </p>
        <p className="text-[color-mix(in_oklab,var(--c-dark-emerald)_40%,var(--c-jubilee-silver))]">✓ 1,204 ready, 3 duplicates skipped</p>
        <p>
          <span className="text-[var(--c-iguazu-blue)]">$</span> <span className="inline-block h-2.5 w-1.5 translate-y-0.5 bg-[var(--c-silver-haze)]" />
        </p>
      </div>
    </div>
  );
}

/** Templates: two stacked document pages. */
function TemplateScreen({ hue, seed, className }: { hue: number; seed: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn("tint relative h-full w-full", className)}>
      <div className="absolute inset-y-2 left-[18%] right-[2%] rotate-3 rounded-[6px] border border-glass-border bg-surface-muted" />
      <div className="absolute inset-y-0 left-[8%] right-[12%] flex flex-col gap-1.5 rounded-[6px] border border-glass-border bg-surface-elevated p-3 shadow-[0_20px_40px_-20px_var(--glass-shadow)]">
        <div className="flex items-start justify-between">
          <span className="h-3 w-12 rounded-sm bg-[var(--tint)]" />
          <span className="h-1.5 w-8 rounded-full bg-line-strong" />
        </div>
        <span className="mt-1 h-1.5 w-1/2 rounded-full bg-line-strong" />
        <div className="mt-1.5 space-y-1 border-y border-line py-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2">
              <span className="h-1 flex-1 rounded-full bg-line-strong" style={{ maxWidth: `${50 + ((seed + i * 17) % 35)}%` }} />
              <span className="ml-auto h-1 w-6 rounded-full bg-line-strong" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <span className="h-1.5 w-8 rounded-full bg-line-strong" />
          <span className="h-1.5 w-10 rounded-full bg-[var(--tint)]" />
        </div>
      </div>
    </div>
  );
}

/** Websites: a browser showing a landing page. */
function WebScreen({ hue, className }: { hue: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn(frame, "bg-surface-elevated", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="ml-2 flex h-2.5 w-1/2 items-center rounded-full bg-surface-muted px-1.5">
          <span className="h-1 w-1/2 rounded-full bg-line-strong" />
        </span>
      </div>
      <div className="flex flex-1 flex-col items-center gap-1.5 px-4 pt-3">
        <span className="h-2 w-1/2 rounded-full bg-ink-muted/60" />
        <span className="h-1.5 w-1/3 rounded-full bg-line-strong" />
        <span className="mt-1 h-3.5 w-16 rounded-[4px] bg-[var(--tint)]" />
        <div className="mt-2 grid w-full grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-[4px] border border-line bg-surface-muted p-1">
              <span className="block h-3 rounded-[2px] bg-[var(--tint-soft)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Extensions: a page with the extension's popup open under the toolbar. */
function ExtensionScreen({ hue, seed, className }: { hue: number; seed: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn(frame, "relative bg-surface-elevated", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="ml-2 h-2.5 w-1/2 rounded-full bg-surface-muted" />
        <span className="ml-auto size-3 rounded-[3px] bg-[var(--tint)]" />
      </div>
      <div className="space-y-1.5 p-3 opacity-60">
        {[70, 55, 80, 45, 62].map((w, i) => (
          <span key={i} className="block h-1.5 rounded-full bg-line-strong" style={{ width: `${(w + seed) % 60 + 30}%` }} />
        ))}
      </div>
      <div className="absolute right-2 top-6 w-[46%] space-y-1.5 rounded-[6px] border border-glass-border bg-surface p-2 shadow-[0_16px_30px_-12px_var(--glass-shadow)]">
        <span className="block h-2 w-2/3 rounded-full bg-[var(--tint)]" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-[var(--tint-soft)]" />
            <span className="h-1 flex-1 rounded-full bg-line-strong" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** AI tools: a conversation. */
function ChatScreen({ hue, className }: { hue: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn(frame, "bg-surface-elevated", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <span className="ml-auto h-4 w-2/5 rounded-[6px] rounded-br-[2px] bg-[var(--tint)]" />
        <div className="w-3/4 space-y-1 rounded-[6px] rounded-bl-[2px] bg-surface-muted p-1.5">
          <span className="block h-1 w-full rounded-full bg-line-strong" />
          <span className="block h-1 w-4/5 rounded-full bg-line-strong" />
          <span className="block h-1 w-2/3 rounded-full bg-line-strong" />
        </div>
        <span className="ml-auto h-4 w-1/3 rounded-[6px] rounded-br-[2px] bg-[var(--tint)]" />
        <div className="mt-auto flex h-4 items-center rounded-full border border-line px-2">
          <span className="h-1 w-1/3 rounded-full bg-line-strong" />
        </div>
      </div>
    </div>
  );
}

/** A settings / form screen. */
function SettingsScreen({ hue, className }: { hue: number; className?: string }) {
  return (
    <div style={hueStyle(hue)} className={cn(frame, "bg-surface-elevated", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <span className="h-2 w-1/3 rounded-full bg-ink-muted/60" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="h-1.5 w-1/3 rounded-full bg-line-strong" />
            <span className="h-4 flex-1 rounded-[4px] border border-line bg-surface-muted" />
          </div>
        ))}
        <div className="flex items-center gap-3">
          <span className="h-1.5 w-1/3 rounded-full bg-line-strong" />
          <span className="relative h-3 w-6 rounded-full bg-[var(--tint)]">
            <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-surface" />
          </span>
        </div>
        <span className="mt-auto ml-auto h-4 w-14 rounded-[4px] bg-[var(--tint)]" />
      </div>
    </div>
  );
}

/** A report / chart screen. */
function ChartScreen({ hue, className }: { hue: number; className?: string }) {
  const bars = [40, 62, 48, 75, 58, 88, 70];
  return (
    <div style={hueStyle(hue)} className={cn(frame, "bg-surface-elevated", className)}>
      <div className="flex h-5 shrink-0 items-center gap-1 border-b border-line px-2">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex-1 space-y-1 rounded-[4px] border border-line p-1.5">
              <span className="block h-1 w-1/2 rounded-full bg-line-strong" />
              <span className="block h-2 w-3/4 rounded-full bg-ink-muted/50" />
            </div>
          ))}
        </div>
        <div className="flex flex-1 items-end gap-1.5 border-b border-line pb-px">
          {bars.map((h, i) => (
            <span key={i} className={cn("flex-1 rounded-t-[2px]", i === 5 ? "bg-[var(--tint)]" : "bg-[var(--tint-soft)]")} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
