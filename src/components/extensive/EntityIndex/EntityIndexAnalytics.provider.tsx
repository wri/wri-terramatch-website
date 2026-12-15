import { createContext, FC, PropsWithChildren, useContext, useState } from "react";

import { SearchResults, useSearchTracking } from "@/hooks/useSearchTracking";
import { createEntityIndexAnalytics, EntityIndexAnalytics } from "@/utils/analytics/entityIndexAnalytics";
import { PageContext } from "@/utils/analytics/pageContext";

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

export const useEntityIndexSearchTracking = (results: SearchResults) => {
  const analytics = useEntityIndexAnalytics();
  return useSearchTracking(analytics?.trackSearchUsed, results);
};

export default EntityIndexAnalyticsProvider;
