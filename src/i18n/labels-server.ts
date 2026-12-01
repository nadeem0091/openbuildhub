import "server-only";
import { getTranslations } from "next-intl/server";
import type { Labels } from "./labels";

/** Label words for async server components (pages). */
export async function getLabels(): Promise<Labels> {
  return (await getTranslations()).raw("labels") as Labels;
}
