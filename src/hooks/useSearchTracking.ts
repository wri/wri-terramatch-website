import { useCallback, useEffect, useRef } from "react";

// The search box reports every keystroke, so a search only counts once the user stops typing.
const SEARCH_TRACKING_DELAY_MS = 1000;

/** Reports index searches through `trackSearchUsed`. Nothing is tracked while it is undefined. */
export const useSearchTracking = (trackSearchUsed: (() => void) | undefined) => {
  const timeoutRef = useRef<number | undefined>(undefined);
  const lastTrackedQueryRef = useRef("");
  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const trackSearch = useCallback(
    (query: string) => {
      lastTrackedQueryRef.current = query;
      trackSearchUsed?.();
    },
    [trackSearchUsed]
  );

  /** Tracks the search once the user stops typing. Clearing the box allows the same search to count again. */
  const trackSearchQueryChanged = useCallback(
    (query: string) => {
      window.clearTimeout(timeoutRef.current);
      const trimmedQuery = query.trim();
      if (trimmedQuery === "") {
        lastTrackedQueryRef.current = "";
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
