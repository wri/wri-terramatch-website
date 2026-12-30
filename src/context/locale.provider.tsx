import { normalizeLocale, tx } from "@transifex/native";
import { createContext, FC, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useMyUser, ValidLocale } from "@/connections/User";
import Log from "@/utils/log";

const LOCALE_STORAGE_KEY = "locale";

export const DEFAULT_LOCALE: ValidLocale = "en-US";

const VALID_LOCALES: ValidLocale[] = ["en-US", "es-MX", "fr-FR", "pt-BR"];

export const isValidLocale = (locale: string): locale is ValidLocale => (VALID_LOCALES as string[]).includes(locale);

/** Remembers the locale for when there is no logged in user to read it from. */
export const storeLocale = (locale: string) => {
  if (isValidLocale(locale)) localStorage.setItem(LOCALE_STORAGE_KEY, locale);
};

const readStoredLocale = (): ValidLocale => {
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored != null && isValidLocale(stored) ? stored : DEFAULT_LOCALE;
};

type LocaleContextValue = {
  locale: ValidLocale;
  setLocale: (locale: ValidLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue>({ locale: DEFAULT_LOCALE, setLocale: () => {} });

/**
 * The locale is the logged in user's locale. Without a logged in user, it's the last locale chosen (or
 * the last logged in user's), stored in the browser.
 */
const LocaleProvider: FC<PropsWithChildren> = ({ children }) => {
  const [, { user, setLocale: setUserLocale }] = useMyUser();
  const [locale, setCurrentLocale] = useState(readStoredLocale);

  const userLocale = user?.locale;
  useEffect(() => {
    if (userLocale != null && isValidLocale(userLocale)) {
      storeLocale(userLocale);
      setCurrentLocale(userLocale);
    }
  }, [userLocale]);

  useEffect(() => {
    const normalized = normalizeLocale(locale);
    if (tx.getCurrentLocale() !== normalized) {
      Log.info("Updating in-browser locale", { normalized, locale });
      tx.setCurrentLocale(normalized);
    }
  }, [locale]);

  const setLocale = useCallback(
    (locale: ValidLocale) => {
      if (setUserLocale != null) {
        // The effect above picks up the new locale once the user update completes.
        setUserLocale(locale);
      } else {
        storeLocale(locale);
        setCurrentLocale(locale);
      }
    },
    [setUserLocale]
  );

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export const useLocale = () => useContext(LocaleContext);

export default LocaleProvider;
