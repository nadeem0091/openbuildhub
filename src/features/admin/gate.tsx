import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getMyRole } from "./queries";

/**
 * Wraps an admin page body: signed-out visitors go to sign in; people without the
 * needed role see a plain note. (The database refuses them anyway.)
 */
export async function AdminGate({ need, next, children }: { need: "moderator" | "admin"; next: string; children: ReactNode }) {
  const { signedIn, role } = await getMyRole();
  if (!signedIn) redirect(`/login?next=${next}`);
  const ok = role === "admin" || (need === "moderator" && role === "moderator");
  if (!ok) {
    const t = await getTranslations("admin");
    return <p className="rounded-lg border border-line bg-surface p-6 text-sm text-ink-2">{t(need === "admin" ? "adminsOnly" : "modsOnly")}</p>;
  }
  return <>{children}</>;
}

export async function AdminTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
      {intro && <p className="mt-2 max-w-2xl text-sm text-ink-2">{intro}</p>}
    </header>
  );
}
