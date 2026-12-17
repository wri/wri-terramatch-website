import { format as _format, subMonths, subWeeks } from "date-fns";
import * as DateLocales from "date-fns/locale";
import { useCallback } from "react";

import { useLocale } from "@/context/locale.provider";

const Locales = DateLocales as Record<string, any>;
/**
 * Collection of most used date manipulator and formatter.
 * @returns { format, subMonths, subWeeks }
 */
export const useDate = () => {
  const { locale } = useLocale();
  const formattedLocale = locale.substring(0, 2);

  /**
   * Formats the date to selected format type and current locale.
   * @param date Date in string value
   * @param format default: dd/MM/yyyy
   * @returns string
   */
  const format = useCallback(
    (date?: string | number | Date | null, format = "dd/MM/yyyy") => {
      if (!date) return "";

      return _format(new Date(date), format, { locale: Locales[formattedLocale] ?? Locales.enUS });
    },
    [formattedLocale]
  );

  return { format, subMonths, subWeeks };
};
