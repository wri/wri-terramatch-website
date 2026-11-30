import { createContext, FC, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from "react";

import { createEntityIndexAnalytics, EntityIndexAnalytics } from "@/utils/analytics/entityIndexAnalytics";
import { PageContext } from "@/utils/analytics/pageContext";

// The search box reports every keystroke, so a search only counts once the user stops typing.
const SEARCH_TRACKING_DELAY_MS = 1000;

const EntityIndexAnalyticsContext = createContext<EntityIndexAnalytics | null>(null);

/** Sends the GA4 events of the sites and nurseries index components inside it with this page_context. */
const EntityIndexAnalyticsProvider: FC<PropsWithChildren<{ pageContext: PageContext }>> = ({
  pageContext,
  children
}) => {
  // Kept for the lifetime of the page, so each project's metric cards are reported once per visit.
  const [analytics] = useState(() => createEntityIndexAnalytics(pageContext));

  return <EntityIndexAnalyticsContext.Provider value={analytics}>{children}</EntityIndexAnalyticsContext.Provider>;
};

/** Null outside a provider, where nothing is tracked (the project Nurseries tab has no agreed page_context). */
export const useEntityIndexAnalytics = (): EntityIndexAnalytics | null => useContext(EntityIndexAnalyticsContext);

export const useEntityIndexSearchTracking = () => {
  const analytics = useEntityIndexAnalytics();
  const timeoutRef = useRef<number | undefined>(undefined);
  const lastTrackedQueryRef = useRef("");
  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const trackSearch = useCallback(
    (query: string) => {
      lastTrackedQueryRef.current = query;
      analytics?.trackSearchUsed();
    },
    [analytics]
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

export default EntityIndexAnalyticsProvider;
