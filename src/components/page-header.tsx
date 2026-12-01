import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, intro, children, className }: { title: ReactNode; intro?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={cn("ambient relative -mt-[72px] pt-[72px]", className)}>
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
        <h1 className="max-w-3xl font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px]">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
