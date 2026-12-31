import { useCallback, useMemo } from "react";
import { NavigationType, useLocation, useNavigate, useNavigationType } from "react-router-dom";

import { useLatestRef } from "@/hooks/useLatestRef";
import { useStableProps } from "@/hooks/useStableProps";

/** Each key holds the list of its values in the query string. A single value filter holds at most one. */
export type UrlFilters<K extends string> = Record<K, string[]>;

/** The query string values for a single value filter: none when it's empty. */
export const toUrlValue = (value: string) => (value === "" ? [] : [value]);

const FILTER_CHANGE_STATE = { isFilterChange: true };

export const useIsFilterChangeUrl = (): boolean => {
  const { state } = useLocation();
  return useNavigationType() === NavigationType.Replace && state?.isFilterChange === true;
};

/**
 * Filter state kept in the query string, so that a page refresh or a copied link keeps it. The URL is the
 * only copy of the state. Changes replace the current history entry, so they don't fill up the back stack,
 * and leave every query param not named in the change as it is.
 *
 * `keys` is a hook dependency and should be a module level constant.
 */
export const useUrlFilters = <K extends string>(keys: readonly K[]) => {
  const { search } = useLocation();
  const navigate = useNavigate();
  // Read when a change is written, so a change made from a timer, or right after another change, starts from the
  // current URL.
  const searchRef = useLatestRef(search);

  // Stable while the given keys are unchanged, so a change to another param doesn't produce new filter arrays.
  const filters = useStableProps(
    useMemo(() => {
      const params = new URLSearchParams(search);
      return Object.fromEntries(keys.map(key => [key, params.getAll(key)])) as UrlFilters<K>;
    }, [keys, search])
  );

  const setFilters = useCallback(
    (changes: Partial<UrlFilters<K>>) => {
      const params = new URLSearchParams(searchRef.current);
      for (const [key, values] of Object.entries(changes) as [K, string[]][]) {
        params.delete(key);
        for (const value of values) params.append(key, value);
      }
      const nextSearch = params.toString();
      if (nextSearch === new URLSearchParams(searchRef.current).toString()) return;

      // A second change before the next render then builds on this one.
      searchRef.current = `?${nextSearch}`;
      navigate({ search: nextSearch }, { replace: true, preventScrollReset: true, state: FILTER_CHANGE_STATE });
    },
    [navigate, searchRef]
  );

  return { filters, setFilters };
};
