import { getRequestConfig } from "next-intl/server";

/**
 * i18n without locale routing for now: everything is English. Urdu strings go
 * in src/i18n/messages/ur.json; switching locales (cookie + RTL) is a later step.
 * The locale is fixed here on purpose, so no request data is read and public
 * pages stay static.
 */
export const locales = ["en", "ur"] as const;
export const defaultLocale = "en";

export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
