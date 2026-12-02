import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { Chip } from "@/components/ui/primitives";
import { getLabels } from "@/i18n/labels-server";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { findUsers, getMyRole } from "@/features/admin/queries";
import { UserActions } from "@/features/admin/controls";
import { getMyProfile } from "@/features/profiles/queries";
import type { TrustLevel } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("usersTitle") };
}

export default function AdminUsersPage(props: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="moderator" next="/admin/users">
        <Body searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}

const mb = (b: number) => `${(b / 1048576).toFixed(b < 10485760 ? 1 : 0)} MB`;

async function Body({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.slice(0, 60) : "";
  const [t, L, users, { role }, me] = await Promise.all([getTranslations("admin"), getLabels(), findUsers(q), getMyRole(), getMyProfile()]);
  return (
    <>
      <AdminTitle title={t("usersTitle")} intro={t("usersIntro")} />
      <form className="mb-5 flex gap-2" role="search">
        <label htmlFor="user-q" className="sr-only">{t("searchPeople")}</label>
        <input id="user-q" name="q" defaultValue={q} placeholder={t("searchPeople")} className="w-full max-w-sm rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink" />
        <button type="submit" className="rounded-md border border-line px-3 text-sm text-ink hover:bg-hover">{t("search")}</button>
      </form>
      <div className="overflow-x-auto rounded-xl elev-1">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-normal">{t("colPerson")}</th>
              <th className="px-2 py-2 font-normal">{t("colTrust")}</th>
              <th className="px-2 py-2 text-right font-normal">{t("colKarma")}</th>
              <th className="px-2 py-2 text-right font-normal">{t("colSoftware")}</th>
              <th className="px-2 py-2 text-right font-normal">{t("colStorage")}</th>
              <th className="px-4 py-2 text-right font-normal">{t("colActions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id} data-user={u.username}>
                <td className="px-4 py-3">
                  <Link href={`/makers/${u.username}`} className="font-medium text-ink hover:underline">{u.name}</Link>
                  <p className="text-xs text-ink-muted">
                    @{u.username} · {t("joined", { date: formatDate(u.joined) })}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <Chip key={r} tone="violet">{t(`roles.${r}`)}</Chip>
                    ))}
                    {u.suspended && <Chip tone="ruby">{t("suspended")}</Chip>}
                  </div>
                </td>
                <td className="px-2 py-3 text-ink-2">{L.trust[u.trust as TrustLevel] ?? u.trust}</td>
                <td className="px-2 py-3 text-right text-ink tabular">{u.karma}</td>
                <td className="px-2 py-3 text-right text-ink tabular">{u.products}</td>
                <td className="px-2 py-3 text-right text-ink-2 tabular">{mb(u.storageBytes)}</td>
                <td className="px-4 py-3">
                  <UserActions id={u.id} name={u.name} suspended={u.suspended} verified={u.verified} roles={u.roles} isAdmin={role === "admin"} self={u.id === me?.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="p-6 text-center text-sm text-ink-muted">{t("noPeople")}</p>}
      </div>
    </>
  );
}
