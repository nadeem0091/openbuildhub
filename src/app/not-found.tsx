import { Lightbulb } from "lucide-react";
import { ButtonLink } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-7xl font-semibold tracking-[-0.04em] text-ink-muted">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink">This page doesn’t exist</h1>
      <p className="mt-2 text-ink-2">The link may be old, or the item was removed. If it’s software you need, someone may build it.</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink href="/explore">Explore software</ButtonLink>
        <ButtonLink href="/ideas/new" variant="secondary">
          <Lightbulb className="size-4 text-copper" aria-hidden /> Ask for it
        </ButtonLink>
      </div>
    </div>
  );
}
