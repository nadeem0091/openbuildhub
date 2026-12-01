import { AppWindow, FileCode2, Globe, Laptop, LayoutTemplate, Puzzle, Smartphone, Sparkles, TabletSmartphone, Terminal, type LucideIcon } from "lucide-react";
import type { KindKey } from "@/lib/labels";
import { useLabels } from "@/i18n/labels";
import type { Platform } from "@/lib/types";
import { cn } from "@/lib/utils";

export const platformIcon: Record<Platform, LucideIcon> = {
  windows: AppWindow,
  macos: Laptop,
  linux: Terminal,
  android: Smartphone,
  ios: TabletSmartphone,
  web: Globe,
  extension: Puzzle,
  source: FileCode2,
};

export function PlatformIcons({ platforms, className }: { platforms: Platform[]; className?: string }) {
  const L = useLabels();
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-ink-muted", className)}>
      {platforms.map((p) => {
        const Icon = platformIcon[p];
        return (
          <span key={p} title={L.platform[p]}>
            <Icon className="size-3.5" aria-hidden />
            <span className="sr-only">{L.platform[p]}</span>
          </span>
        );
      })}
    </span>
  );
}

export const kindIcon: Record<KindKey, LucideIcon> = {
  desktop: AppWindow,
  mobile: Smartphone,
  web: Globe,
  templates: LayoutTemplate,
  ai: Sparkles,
  extensions: Puzzle,
  scripts: FileCode2,
};
