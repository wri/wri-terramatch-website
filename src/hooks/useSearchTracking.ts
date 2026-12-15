import { useCallback, useEffect, useRef, useState } from "react";

// The search box reports every keystroke, so a search only counts once the user stops typing.
const SEARCH_TRACKING_DELAY_MS = 1000;

export type SearchResults = {
  /** How many results the index shows for the current search. */
  resultCount: number;
  /** True while the results of the current search are loading, so `resultCount` isn't final yet. */
  loading: boolean;
};

/**
 * Reports index searches through `trackSearchUsed`, with the result count once the search's results have loaded.
 * Nothing is tracked while it is undefined.
 */
export const useSearchTracking = (
  trackSearchUsed: ((resultCount: number) => void) | undefined,
  { resultCount, loading }: SearchResults
) => {
  const timeoutRef = useRef<number | undefined>(undefined);
  const lastTrackedQueryRef = useRef("");
  // A search waiting for its results to load before it's reported.
  const [hasPendingSearch, setHasPendingSearch] = useState(false);
  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  useEffect(() => {
    if (!hasPendingSearch || loading) return;

    setHasPendingSearch(false);
    trackSearchUsed?.(resultCount);
  }, [hasPendingSearch, loading, resultCount, trackSearchUsed]);

  const trackSearch = useCallback((query: string) => {
    lastTrackedQueryRef.current = query;
    setHasPendingSearch(true);
  }, []);

  /** Tracks the search once the user stops typing. Clearing the box allows the same search to count again. */
  const trackSearchQueryChanged = useCallback(
    (query: string) => {
      window.clearTimeout(timeoutRef.current);
      const trimmedQuery = query.trim();
      if (trimmedQuery === "") {
        lastTrackedQueryRef.current = "";
        setHasPendingSearch(false);
        return;
      }
      if (trimmedQuery === lastTrackedQueryRef.current) return;

      timeoutRef.current = window.setTimeout(() => trackSearch(trimmedQuery), SEARCH_TRACKING_DELAY_MS);
    },
    [trackSearch]
  );

  /** Tracks a search the user submits in one step, such as picking a suggestion. */
  const trackSearchSubmitted = useCallback(
    (query: string) => {
      window.clearTimeout(timeoutRef.current);
      const trimmedQuery = query.trim();
      if (trimmedQuery === "" || trimmedQuery === lastTrackedQueryRef.current) return;

      trackSearch(trimmedQuery);
    },
    [trackSearch]
  );

  return { trackSearchQueryChanged, trackSearchSubmitted };
};
