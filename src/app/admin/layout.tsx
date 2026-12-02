import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { getMyRole } from "@/features/admin/queries";
import { AdminNav } from "@/features/admin/nav";

export const metadata: Metadata = { robots: { index: false } };

/** Admin area: own layout with a side menu. Each page still checks the role (and the database checks again). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Suspense fallback={<AdminNav isAdmin={false} />}>
          <Nav />
        </Suspense>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function Nav() {
  const { role } = await getMyRole();
  return <AdminNav isAdmin={role === "admin"} />;
}
