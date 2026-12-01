import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-muted", className)} />;
}

/** Shared loading layout for detail pages (product, idea, maker). */
export function DetailSkeleton() {
  const t = useTranslations("common");
  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6" aria-busy="true" aria-label={t("loading")}>
      <Bone className="h-4 w-40" />
      <div className="mt-8 flex items-center gap-5">
        <Bone className="size-20 rounded-[24px]" />
        <div className="flex-1 space-y-3">
          <Bone className="h-9 w-2/3 max-w-md" />
          <Bone className="h-4 w-full max-w-xl" />
        </div>
      </div>
      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Bone className="h-56 w-full rounded-xl" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-5/6" />
          <Bone className="h-4 w-4/6" />
        </div>
        <Bone className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}
