import { ValidLocale } from "@/connections/User";

/**
 * Locales the Next router used to put at the start of the path, keyed in lower case because Next
 * matched them case-insensitively. Next also accepted the bare languages "en" and "es".
 */
const LEGACY_URL_LOCALES: Record<string, ValidLocale> = {
  en: "en-US",
  "en-us": "en-US",
  es: "es-MX",
  "es-mx": "es-MX",
  "fr-fr": "fr-FR",
  "pt-br": "pt-BR"
};

/** Removes a locale prefix left over from Next routing ("/es-MX/auth/login"), returning the locale it named. */
export const stripLegacyLocale = (pathname: string): { pathname: string; locale?: ValidLocale } => {
  const [, firstSegment] = pathname.split("/");
  const locale = LEGACY_URL_LOCALES[firstSegment.toLowerCase()];
  if (locale == null) return { pathname };

  const stripped = pathname.slice(firstSegment.length + 1);
  return { pathname: stripped === "" ? "/" : stripped, locale };
};
