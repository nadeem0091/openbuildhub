import { getCurrentUserId } from "@/lib/supabase/server";
import { ReportButton } from "./report-button";

/** Server wrapper: knows whether the visitor is signed in. Render inside <Suspense>. */
export async function ReportSlot(props: { targetType: "product" | "file" | "review" | "comment" | "idea" | "user"; targetId: string; next: string; label?: string; compact?: boolean }) {
  const signedIn = Boolean(await getCurrentUserId());
  return <ReportButton {...props} signedIn={signedIn} />;
}
