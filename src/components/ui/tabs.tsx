"use client";

import { motion } from "motion/react";
import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Accessible tabs (roving focus, arrow keys). Tab can be preselected with #<key> in the URL. */
export function Tabs({ tabs, className }: { tabs: { key: string; label: ReactNode; panel: ReactNode }[]; className?: string }) {
  const [active, setActive] = useState(tabs[0].key);
  const id = useId();

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (tabs.some((t) => t.key === h)) setActive(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  const select = (key: string) => {
    setActive(key);
    history.replaceState(null, "", `#${key}`);
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const next = tabs[(i + d + tabs.length) % tabs.length];
    select(next.key);
    document.getElementById(`${id}-${next.key}`)?.focus();
  };

  return (
    <div className={className}>
      <div role="tablist" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t, i) => {
          const on = t.key === active;
          return (
            <button
              key={t.key}
              id={`${id}-${t.key}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`${id}-${t.key}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(t.key)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn("relative shrink-0 px-3 pb-3 pt-1 text-sm transition-colors", on ? "text-ink" : "text-ink-muted hover:text-ink-2")}
            >
              {t.label}
              {on && <motion.span layoutId={`${id}-bar`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink" />}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.key} id={`${id}-${t.key}-panel`} role="tabpanel" aria-labelledby={`${id}-${t.key}`} hidden={t.key !== active} className="pt-6">
          {t.panel}
        </div>
      ))}
    </div>
  );
}
