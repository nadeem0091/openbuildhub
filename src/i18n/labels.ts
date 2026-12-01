import { useTranslations } from "next-intl";
import type en from "./messages/en.json";

export type Labels = (typeof en)["labels"];

/** Label words (platforms, trust levels, licences, stages, …) for components.
 *  Works in client components and in non-async server components. */
export function useLabels(): Labels {
  return useTranslations().raw("labels") as Labels;
}
